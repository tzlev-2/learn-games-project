import { expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { SQL } from 'bun';
import { services } from '../src/service';
import { sqlite } from 'platform-storage/sqlite';
import { connectPostgres } from 'platform-storage/postgres';
import { checkpoints, migrationV1, positions, tables } from 'platform-storage/migration';
import { memory } from 'platform-storage/memory';
import type { Principal, Publication, Stores } from 'learning-platform';
import { measureIngestion } from './ingestion-load';

const actor: Principal = {
  subject: 'teacher',
  workspaceId: 'old-' + crypto.randomUUID(),
  learners: ['a'],
  permissions: [
    'learning.record',
    'learning.events.read',
    'learning.summary.read',
    'content.publish',
    'content.read'
  ]
};
const key = { workspaceId: actor.workspaceId, learnerId: 'a', id: 's' };
const info = { schemaVersion: 1, gameId: 'wordys-game', skillId: 'spelling' };
const event = (sequence: number) => ({
  id: 'e' + sequence,
  sequence,
  at: 1,
  type: 'word.completed',
  data: { word: 'example', beginner: false }
});
const pack = (...numbers: number[]) => ({ ...info, events: numbers.map(event) });
const envelope = (value: unknown) => ({ subject: actor.subject, receivedAt: 1, value });
const legacy = JSON.stringify(envelope(pack(1, 2)), null, 2);
const content: Publication = {
  schemaVersion: 1,
  title: 'set',
  items: [{ type: 'word', id: 'w', text: 'example' }]
};
const publication = JSON.stringify(envelope(content));
const scope = [key.workspaceId, key.learnerId, key.id];

function oldDatabase(payload = legacy) {
  const db = new Database(':memory:');
  db.run(migrationV1('content'));
  db.run(migrationV1('tracking'));
  db.run(`INSERT INTO ${tables.tracking} VALUES (?,?,?,1,?)`, [...scope, payload]);
  db.run(`INSERT INTO ${tables.content} VALUES (?,?,?,1,?)`, [...scope, publication]);
  return db;
}

async function upgrade(stores: Stores) {
  const svc = services(stores);
  expect(await svc.read(actor, key)).toEqual({ ok: true, value: { ...content, revision: 1 } });
  expect(await svc.write(actor, key, { ...content, expectedRevision: 1 })).toMatchObject({
    ok: true
  });
  expect(await svc.receive(actor, key, pack(1, 3))).toEqual({
    ok: true,
    value: { accepted: 1, duplicates: 1, nextSequence: 4 }
  });
  expect(await svc.receive(actor, key, pack(2))).toMatchObject({
    value: { accepted: 0, duplicates: 1 }
  });
  expect(await svc.inspect(actor, key, false)).toMatchObject({
    value: { count: 3, metrics: { completed: 3 } }
  });
}

test('reopens the previous SQLite schema, fills missing projections and preserves the exact backup', async () => {
  const db = oldDatabase();
  const backup = db.serialize();
  await upgrade(sqlite(db));
  for (const [table, original] of [
    [tables.tracking, legacy],
    [tables.content, publication]
  ]) {
    const rows = db
      .query<{ payload: string }, []>(`SELECT payload FROM ${table} ORDER BY revision`)
      .all();
    expect(rows.length).toBe(2);
    expect(rows[0].payload).toBe(original);
    expect(JSON.parse(rows[1].payload).schemaVersion).toBe(1);
  }
  const reopened = Database.deserialize(db.serialize());
  db.close();
  const stores = sqlite(reopened);
  let replays = 0;
  const svc = services({
    ...stores,
    tracking: {
      ...stores.tracking,
      history(key) {
        replays++;
        return stores.tracking.history(key);
      }
    }
  });
  expect(await svc.receive(actor, key, pack(3))).toMatchObject({ value: { duplicates: 1 } });
  expect(replays).toBe(0);
  reopened.run(`DELETE FROM ${checkpoints} WHERE revision=2`);
  expect(await svc.receive(actor, key, pack(4))).toMatchObject({ value: { accepted: 1 } });
  expect(replays).toBe(1);
  reopened.run(`DELETE FROM ${positions}`);
  expect(await svc.receive(actor, key, pack(1))).toMatchObject({ value: { duplicates: 1 } });
  expect(replays).toBe(2);
  expect(await svc.receive(actor, key, pack(5))).toMatchObject({ value: { accepted: 1 } });
  expect(replays).toBe(2);
  reopened.run(`DELETE FROM ${positions} WHERE sequence=2`);
  expect(
    await svc.receive(actor, key, {
      ...info,
      events: [{ ...event(6), id: 'e2' }]
    })
  ).toMatchObject({ ok: false, reason: 'conflict' });
  expect(replays).toBe(3);
  expect(await svc.receive(actor, key, pack(6))).toMatchObject({ value: { accepted: 1 } });
  expect(replays).toBe(4);
  reopened.close();
  const restored = Database.deserialize(backup);
  expect(await services(sqlite(restored)).inspect(actor, key, true)).toMatchObject({
    value: pack(1, 2)
  });
  restored.close();
});

test('rejects unknown versions and malformed journals without creating derived data', async () => {
  for (const [raw, reason] of [
    ['{', 'corrupt'],
    [JSON.stringify(envelope(pack(1, 3))), 'corrupt'],
    [JSON.stringify({ schemaVersion: 2 }), 'future'],
    [JSON.stringify(envelope({ ...pack(1), schemaVersion: 2 })), 'future']
  ] as const) {
    const db = oldDatabase(raw);
    const svc = services(sqlite(db));
    expect(await svc.receive(actor, key, pack(3))).toEqual({ ok: false, reason });
    expect(await svc.inspect(actor, key, false)).toEqual({ ok: false, reason });
    expect(db.query(`SELECT payload FROM ${tables.tracking}`).all()).toEqual([{ payload: raw }]);
    for (const table of [positions, checkpoints])
      expect(db.query(`SELECT * FROM ${table}`).all()).toEqual([]);
    db.close();
  }
});

test('detects an unreadable checkpoint or pointer, and corruption of the authoritative log at replay', async () => {
  const db = oldDatabase();
  const svc = services(sqlite(db));
  await svc.receive(actor, key, pack(1));
  db.run(`UPDATE ${positions} SET schema_version=2 WHERE sequence=1`);
  expect(await svc.receive(actor, key, pack(1))).toEqual({ ok: false, reason: 'future' });
  db.run(`UPDATE ${checkpoints} SET payload=json_set(payload,'$.info.gameId','another')`);
  expect(await svc.receive(actor, key, pack(3))).toEqual({ ok: false, reason: 'corrupt' });
  db.run(`UPDATE ${checkpoints} SET payload='{}'`);
  expect(await svc.receive(actor, key, pack(3))).toEqual({ ok: false, reason: 'corrupt' });
  db.run(`UPDATE ${checkpoints} SET payload='{"schemaVersion":2}'`);
  expect(await svc.receive(actor, key, pack(3))).toEqual({ ok: false, reason: 'future' });
  db.run(`UPDATE ${tables.content} SET payload='{"schemaVersion":2}'`);
  expect(await svc.write(actor, key, { ...content, expectedRevision: 1 })).toEqual({
    ok: false,
    reason: 'future'
  });
  expect(db.query(`SELECT payload FROM ${tables.tracking}`).all()).toEqual([{ payload: legacy }]);
  db.run(`UPDATE ${tables.tracking} SET payload='{}'`);
  expect(await svc.inspect(actor, key, true)).toEqual({ ok: false, reason: 'corrupt' });
  db.close();
});

test('SQLite rolls back even when the last insert silently changes zero rows', async () => {
  const db = new Database(':memory:');
  const svc = services(sqlite(db));
  db.run(`CREATE TRIGGER stop BEFORE INSERT ON ${checkpoints} BEGIN SELECT RAISE(IGNORE); END`);
  expect(await svc.receive(actor, key, pack(1))).toEqual({ ok: false, reason: 'storage' });
  for (const table of [tables.tracking, positions, checkpoints])
    expect(db.query(`SELECT * FROM ${table}`).all()).toEqual([]);
  db.run('DROP TRIGGER stop');
  expect(await svc.receive(actor, key, pack(1))).toMatchObject({ value: { accepted: 1 } });
  db.close();
});

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'PostgreSQL migrates legacy rows and reopens without rewriting them',
  async () => {
    const url = process.env.LG_TEST_POSTGRES!;
    const db = new SQL(url);
    try {
      for (const domain of ['content', 'tracking'] as const) {
        await db.unsafe(migrationV1(domain));
        await db.unsafe(`INSERT INTO ${tables[domain]} VALUES ($1,$2,$3,1,$4)`, [
          ...scope,
          domain === 'tracking' ? legacy : publication
        ]);
      }
      const before = await connectPostgres(url);
      try {
        await upgrade(before.stores);
      } finally {
        await before.close();
      }
      const after = await connectPostgres(url, ['tracking']);
      try {
        const svc = services({ content: memory().content, tracking: after.stores.tracking });
        expect(await svc.receive(actor, key, pack(1, 4))).toMatchObject({
          value: { accepted: 1, duplicates: 1 }
        });
        const [row] =
          await db`SELECT payload FROM lg_tracking_v1 WHERE workspace_id=${key.workspaceId} AND revision=1`;
        expect(row.payload).toBe(legacy);
      } finally {
        await after.close();
      }
    } finally {
      await db.close();
    }
  }
);

test('two thousand events and an old retry require no journal replay on the normal path', async () => {
  const { writes, withRetry } = await measureIngestion();
  expect(withRetry).toMatchObject({ replays: 0, events: 0, batches: 0, lookups: 101 });
  expect(writes).toMatchObject({ sourceRows: 0, sourceEvents: 0 });
  expect(withRetry).toMatchObject({ sourceRows: 1, sourceEvents: 20 });
  expect(writes.bytes).toBeLessThan(512 * 100);
  expect(withRetry.bytes - writes.bytes).toBeLessThan(1024);
});

test('rejects a changed assessment seed before reusing a matching revision', async () => {
  const db = new Database(':memory:');
  const svc = services(sqlite(db));
  const input = {
    schemaVersion: 1,
    gameId: 'find-letter-game',
    skillId: 'reading-baseline',
    events: [
      {
        sequence: 1,
        id: 'a',
        at: 1,
        type: 'assessment.start',
        data: { version: 1, seed: 1, curriculum: 'he-reading-v1' }
      }
    ]
  };
  try {
    expect(await svc.receive(actor, key, input)).toMatchObject({ ok: true });
    db.run(
      `UPDATE ${tables.tracking} SET payload=json_set(payload,'$.value.events[0].data.seed',2)`
    );
    const pause = {
      ...input,
      events: [{ sequence: 2, id: 'p', at: 2, type: 'assessment.pause', data: { step: 0 } }]
    };
    expect(await svc.receive(actor, key, pause)).toEqual({ ok: false, reason: 'corrupt' });
    expect(db.query(`SELECT revision FROM ${tables.tracking}`).all()).toEqual([{ revision: 1 }]);
  } finally {
    db.close();
  }
});

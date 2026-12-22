import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { SQL } from 'bun';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fail, ok, type Resource } from 'learning-platform';
import { memory } from 'platform-storage/memory';
import { connectPostgres } from 'platform-storage/postgres';
import { sqlite } from 'platform-storage/sqlite';
import {
  checkpoints,
  erased,
  erasing,
  migrationV1,
  positions,
  tables
} from 'platform-storage/migration';
import { batch, checkpoint, erasureContract, publication } from './erasure-contract';
import { services } from '../src/service';

const key = { workspaceId: 'here', learnerId: 'student', id: 'lesson' };
const image = { provider: 'private', key: 'image', version: 'v1' };

test('memory protects erased content, projections and media', async () => {
  const stores = memory();
  await erasureContract(stores, stores, key.workspaceId);
});

test('two SQLite connections share the erasure guards across restart', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'learn-erase-'));
  const file = join(dir, 'store.sqlite');
  const first = new Database(file);
  const second = new Database(file);
  try {
    try {
      await erasureContract(sqlite(first), sqlite(second), key.workspaceId);
      for (const table of [tables.content, tables.tracking, positions, checkpoints]) {
        expect(
          first
            .query(`SELECT * FROM ${table} WHERE workspace_id=? AND learner_id=?`)
            .all(key.workspaceId, key.learnerId)
        ).toEqual([]);
      }
      expect(first.query(`SELECT * FROM ${erasing}`).all()).toEqual([]);
      for (const table of Object.values(erased)) {
        const rows = first.query(`SELECT * FROM ${table}`).all();
        expect(rows.length).toBeGreaterThan(0);
        for (const row of rows)
          expect(row).toEqual({ digest: expect.stringMatching(/^[0-9a-f]{64}$/) });
      }
    } finally {
      first.close();
      second.close();
    }
    const reopened = new Database(file);
    try {
      const { content, tracking } = sqlite(reopened);
      expect(await tracking.append(key, 0, batch())).toEqual(fail('forbidden'));
      expect(await content.publish(key, 0, publication())).toEqual(fail('forbidden'));
      expect(await content.publish({ ...key, learnerId: '' }, 2, publication(image))).toEqual(
        fail('forbidden')
      );
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'PostgreSQL serializes erasure across independent pools',
  async () => {
    const url = process.env.LG_TEST_POSTGRES!;
    const first = await connectPostgres(url);
    const second = await connectPostgres(url);
    try {
      await erasureContract(first.stores, second.stores, 'erasure-' + crypto.randomUUID());
    } finally {
      await first.close();
      await second.close();
    }
  }
);

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'SQLite erasure markers survive transfer to PostgreSQL without identifiers',
  async () => {
    const url = process.env.LG_TEST_POSTGRES!;
    const db = new Database(':memory:');
    const pg = new SQL(url);
    const destination = await connectPostgres(url);
    try {
      const source = sqlite(db);
      const target = { ...key, workspaceId: 'transfer-' + crypto.randomUUID() };
      const sibling = { ...target, learnerId: 'sibling' };
      expect(await source.content.publish(target, 0, publication(image))).toEqual(ok(true));
      expect(await source.content.eraseLearner(target, async () => ok(true))).toEqual(ok(true));
      expect(await source.tracking.eraseLearner(target)).toEqual(ok(true));
      expect(await source.tracking.append(sibling, 0, batch())).toEqual(ok(true));
      expect(await source.tracking.eraseSession(sibling, 1)).toEqual(ok(true));
      for (const table of Object.values(erased)) {
        const rows = db.query<{ digest: string }, []>(`SELECT digest FROM ${table}`).all();
        for (const row of rows)
          await pg.unsafe(`INSERT INTO ${table} (digest) VALUES ($1)`, [row.digest]);
      }
      const { content, tracking } = destination.stores;
      expect(await tracking.append(target, 0, batch())).toEqual(fail('forbidden'));
      expect(await tracking.append(sibling, 0, batch())).toEqual(fail('forbidden'));
      expect(await tracking.append({ ...sibling, id: 'later' }, 0, batch())).toEqual(ok(true));
      expect(await content.publish(target, 0, publication())).toEqual(fail('forbidden'));
      expect(await content.publish(sibling, 0, publication(image))).toEqual(fail('forbidden'));
      expect(await content.publish(sibling, 0, publication())).toEqual(ok(true));
    } finally {
      db.close();
      await pg.close();
      await destination.close();
    }
  }
);

test('SQLite migrates the old catalog and scans past the first page before removing files', async () => {
  const db = new Database(':memory:');
  try {
    db.run(migrationV1('content'));
    const { schemaVersion: _, ...legacy } = publication(image);
    const insert = db.query(`INSERT INTO ${tables.content} VALUES ('here',?,'lesson',?,?)`);
    for (let revision = 1; revision <= 101; revision++)
      insert.run('student', revision, JSON.stringify(legacy));
    insert.run('third', 1, JSON.stringify(legacy));
    const { content } = sqlite(db, ['content']);
    const removed: Resource[] = [];
    expect(
      await content.eraseLearner(key, async (ref) => {
        removed.push(ref);
        return ok(true);
      })
    ).toEqual(ok(true));
    expect(removed).toEqual([]);
    expect(db.query(`SELECT learner_id,payload FROM ${tables.content}`).all()).toEqual([
      { learner_id: 'third', payload: JSON.stringify(legacy) }
    ]);
  } finally {
    db.close();
  }
});

test('unreadable history in another learner stops media erasure, then the same operation can resume', async () => {
  const db = new Database(':memory:');
  try {
    const { content } = sqlite(db, ['content']);
    await content.publish(key, 0, publication(image));
    await content.publish({ ...key, learnerId: 'other' }, 0, publication());
    const removed: Resource[] = [];
    const remove = async (ref: Resource) => {
      removed.push(ref);
      return ok(true);
    };
    const update = db.query(`UPDATE ${tables.content} SET payload=? WHERE learner_id='other'`);
    for (const [payload, reason] of [
      ['{', 'corrupt'],
      ['{"schemaVersion":2}', 'future']
    ] as const) {
      update.run(payload);
      expect(await content.eraseLearner(key, remove)).toEqual(fail(reason));
      expect(removed).toEqual([]);
      expect(await content.get(key)).toEqual(ok({ revision: 1, payload: publication(image) }));
    }
    update.run(JSON.stringify(publication()));
    expect(await sqlite(db).content.eraseLearner(key, remove)).toEqual(ok(true));
    expect(removed).toEqual([image]);
  } finally {
    db.close();
  }
});

test('a late rebuild of a missing projection cannot restore a session after cleanup', async () => {
  const db = new Database(':memory:');
  try {
    const stores = sqlite(db, ['tracking']);
    const { tracking } = stores;
    expect(await tracking.append(key, 0, batch())).toEqual(ok(true));
    const rows = [{ revision: 1, payload: batch() }];
    expect(await tracking.eraseSession(key, 1)).toEqual(ok(true));
    expect(await tracking.rebuild!(key, rows, checkpoint(key, 1))).toEqual(ok(false));
    const delayed = await services(stores).receive(
      {
        subject: 'teacher',
        workspaceId: key.workspaceId,
        learners: '*',
        permissions: ['learning.record']
      },
      key,
      batch(2).value
    );
    expect(delayed).toEqual(fail('forbidden'));
    for (const table of [tables.tracking, positions, checkpoints])
      expect(db.query(`SELECT * FROM ${table}`).all()).toEqual([]);
  } finally {
    db.close();
  }
});

test('a silently skipped DELETE rolls back all rows and allows retry after reopening', async () => {
  const db = new Database(':memory:');
  try {
    const { tracking, content } = sqlite(db);
    await tracking.append(key, 0, batch(), checkpoint(key, 1));
    await content.publish(key, 0, publication(image));
    await content.publish(key, 1, publication());
    for (const table of [positions, tables.content])
      db.run(`CREATE TRIGGER skip_${table} BEFORE DELETE ON ${table}
        WHEN OLD.revision=1 BEGIN SELECT RAISE(IGNORE); END`);
    expect(await tracking.eraseSession(key, 1)).toEqual(fail('storage'));
    expect(await content.eraseLearner(key, async () => ok(true))).toEqual(fail('storage'));
    for (const table of [tables.tracking, positions, checkpoints])
      expect(db.query(`SELECT * FROM ${table}`).all()).toHaveLength(1);
    expect(db.query(`SELECT * FROM ${tables.content}`).all()).toHaveLength(2);
    expect(db.query(`SELECT * FROM ${erased.tracking}`).all()).toHaveLength(0);
    expect(db.query(`SELECT * FROM ${erasing}`).all()).toHaveLength(1);
    for (const table of [positions, tables.content]) db.run(`DROP TRIGGER skip_${table}`);
    const retry = sqlite(db);
    expect(await retry.tracking.eraseSession(key, 1)).toEqual(ok(true));
    expect(await retry.content.eraseLearner(key, async () => ok(true))).toEqual(ok(true));
  } finally {
    db.close();
  }
});

test('a failed guard insert cannot turn erasure into a reversible deletion', async () => {
  const db = new Database(':memory:');
  try {
    const { tracking, content } = sqlite(db);
    await tracking.append(key, 0, batch());
    await content.publish(key, 0, publication());
    for (const table of Object.values(erased))
      db.run(
        `CREATE TRIGGER skip_${table} BEFORE INSERT ON ${table} BEGIN SELECT RAISE(IGNORE); END`
      );
    expect(await tracking.eraseLearner(key)).toEqual(fail('storage'));
    expect(await tracking.eraseSession(key, 1)).toEqual(fail('storage'));
    expect(await content.eraseLearner(key, async () => ok(true))).toEqual(fail('storage'));
    for (const table of Object.values(tables))
      expect(db.query(`SELECT * FROM ${table}`).all()).toHaveLength(1);
  } finally {
    db.close();
  }
});

test('restored rows remain unreadable behind current markers and allow physical removal again', async () => {
  const db = new Database(':memory:');
  try {
    const { tracking, content } = sqlite(db);
    const insert = (table: string, payload: unknown) =>
      db.run(`INSERT INTO ${table} VALUES (?,?,?,1,?)`, [
        key.workspaceId,
        key.learnerId,
        key.id,
        JSON.stringify(payload)
      ]);
    expect(await tracking.append(key, 0, batch(), checkpoint(key, 1))).toEqual(ok(true));
    expect(await tracking.eraseSession(key, 1)).toEqual(ok(true));
    insert(tables.tracking, batch());
    expect(await tracking.list(key)).toEqual(fail('conflict'));
    expect(await tracking.history(key)).toEqual(ok([]));
    expect(await tracking.resume!(key, [])).toEqual(fail('forbidden'));
    expect(
      await tracking.rebuild!(key, [{ revision: 1, payload: batch() }], checkpoint(key, 1))
    ).toEqual(ok(false));
    expect(await tracking.eraseLearner(key)).toEqual(ok(true));
    insert(tables.tracking, batch());
    expect(await tracking.list(key)).toEqual(ok([]));
    expect(await tracking.history(key)).toEqual(ok([]));
    expect(await tracking.eraseLearner(key)).toEqual(ok(true));

    expect(await content.publish(key, 0, publication(image))).toEqual(ok(true));
    expect(await content.eraseLearner(key, async () => ok(true))).toEqual(ok(true));
    insert(tables.content, publication(image));
    expect(await content.get(key)).toEqual(ok(null));
    expect(await content.list(key)).toEqual(ok([]));
    expect(await content.mediaErased(key.workspaceId, image)).toEqual(ok(true));
    expect(await content.mediaErased('foreign', image)).toEqual(ok(false));
    const removed: Resource[] = [];
    expect(
      await content.eraseLearner(key, async (ref) => {
        removed.push(ref);
        return ok(true);
      })
    ).toEqual(ok(true));
    expect(removed).toEqual([image]);
    for (const table of [tables.tracking, tables.content, erasing, positions, checkpoints])
      expect(db.query(`SELECT 1 FROM ${table}`).all()).toEqual([]);
  } finally {
    db.close();
  }
});

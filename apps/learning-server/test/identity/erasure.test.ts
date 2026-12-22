import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { Client } from 'pg';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { connectPostgresIdentity } from 'platform-storage/identity/postgres';
import { identityMigrations } from 'platform-storage/identity/migration';
import { readPrivacy, type Document } from 'learning-platform/identity';
import { fixture, start } from './fixture';
import { client } from './contract';
import { erasureContract } from './erasure';

test('SQLite blocks stale grants and physically removes learner, audit, devices and invitations', async () => {
  const db = new Database(':memory:');
  try {
    const store = sqliteIdentity(db);
    const { app } = fixture(store, () => start);
    const { scope, deviceId } = await erasureContract(store, async (req) => app.fetch(req), start);
    const rows = JSON.stringify(db.query('SELECT * FROM lg_identity_v1').all());
    expect(rows).not.toContain(scope.learnerId);
    expect(rows).not.toContain(deviceId);
    expect(db.query("SELECT * FROM lg_identity_privacy_v1 WHERE state='done'").all()).toEqual([
      {
        scope_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
        schema_version: 1,
        state: 'done',
        learner_id: null,
        workspace_id: null,
        days: null
      }
    ]);
  } finally {
    db.close();
  }
});

test('legacy learner, interrupted finalization, reopen, retry and restore with a preserved marker', async () => {
  let db = new Database(':memory:');
  try {
    for (const sql of identityMigrations[0].statements) db.run(sql);
    const scope = { learnerId: 'legacy', workspaceId: 'old' };
    const student = JSON.stringify({
      entity: 'learner',
      id: scope.learnerId,
      workspaceId: scope.workspaceId,
      schemaVersion: 1,
      nickname: 'Old',
      created: { subject: 'owner', at: start }
    });
    const restore = () =>
      db.run(
        `INSERT INTO lg_identity_v1(entity,id,workspace_id,revision,payload)
      VALUES ('learner','legacy','old',1,?)`,
        [student]
      );
    restore();
    const store = sqliteIdentity(db);
    expect(await store.retention(scope)).toEqual({ ok: true, value: null });
    expect(await store.setRetention(scope, 3)).toEqual({ ok: true, value: true });
    db.run('UPDATE lg_identity_privacy_v1 SET schema_version=2');
    for (const result of [
      await store.retention(scope),
      await store.setRetention(scope, 7),
      await store.beginErasure(scope)
    ])
      expect(result).toEqual({ ok: false, reason: 'unsupported' });
    db.run('UPDATE lg_identity_privacy_v1 SET schema_version=1');
    expect(await store.retention(scope)).toEqual({ ok: true, value: 3 });
    const saved = db
      .query<{ scope_hash: string }, []>('SELECT scope_hash FROM lg_identity_privacy_v1')
      .get()!;
    db.run('UPDATE lg_identity_privacy_v1 SET scope_hash=?', ['0'.repeat(64)]);
    expect(await store.retention(scope)).toEqual({ ok: false, reason: 'corrupt' });
    db.run('UPDATE lg_identity_privacy_v1 SET scope_hash=?', [saved.scope_hash]);
    expect(await store.beginErasure(scope)).toEqual({ ok: true, value: 'started' });
    db.run(`CREATE TRIGGER stop BEFORE UPDATE ON lg_identity_privacy_v1
      WHEN NEW.state='done' BEGIN SELECT RAISE(ABORT, 'interrupted'); END`);
    expect(await store.finishErasure(scope)).toEqual({ ok: false, reason: 'storage' });
    expect(db.query('SELECT * FROM lg_identity_v1').all()).toEqual([]);
    const snapshot = db.serialize();
    db.close();
    db = Database.deserialize(snapshot);
    const reopened = sqliteIdentity(db);
    expect(await reopened.pendingErasures('old')).toEqual({ ok: true, value: ['legacy'] });
    expect(await reopened.beginErasure(scope)).toEqual({ ok: true, value: 'pending' });
    db.run('DROP TRIGGER stop');
    expect(await reopened.finishErasure(scope)).toEqual({ ok: true, value: true });
    restore();
    expect(await reopened.learners('old')).toEqual({ ok: true, value: [] });
    expect(await reopened.get('learner', 'legacy')).toEqual({ ok: true, value: null });
    expect(await reopened.retention(scope)).toEqual({ ok: false, reason: 'not_found' });
    expect(await reopened.finishErasure(scope)).toEqual({ ok: true, value: true });
    expect(db.query('SELECT * FROM lg_identity_v1').all()).toEqual([]);
  } finally {
    db.close();
  }
});

test('privacy schema rejects malformed, mixed and future records', () => {
  const row = {
    schemaVersion: 1,
    state: 'pending',
    workspaceId: 'a',
    learnerId: 'b',
    scopeHash: 'f'.repeat(64),
    days: null
  } as const;
  expect(readPrivacy(row)).toEqual({ ok: true, value: row });
  expect(readPrivacy({ ...row, schemaVersion: 2 })).toEqual({ ok: false, reason: 'unsupported' });
  for (const patch of [
    { schemaVersion: undefined },
    { days: 3 },
    { state: 'done' },
    { workspaceId: '' },
    { scopeHash: 'invalid' },
    { state: 'retention', days: -1 },
    { extra: true }
  ])
    expect(readPrivacy({ ...row, ...patch })).toEqual({ ok: false, reason: 'corrupt' });
});

test('an erasure between authorization and audit cancels access without affecting a sibling grant', async () => {
  const db = new Database(':memory:');
  try {
    const store = sqliteIdentity(db);
    const { app } = fixture(
      {
        ...store,
        async write(document, revision) {
          if (document.entity === 'audit' && document.allowed) {
            expect(await store.beginErasure(document)).toEqual({ ok: true, value: 'started' });
          }
          return store.write(document, revision);
        }
      },
      () => start
    );
    const { setup, call, guest, invite, acceptPath } = client(async (req) => app.fetch(req));
    const { first, second, students, b } = await setup();
    for (const student of [first, second]) {
      const { token } = await invite(student, 'events', start + 1_000);
      await call(acceptPath, guest, 'POST', { token });
    }
    await call(first + '/sessions/missing/events', guest, 'GET', undefined, 403);
    expect(db.query("SELECT * FROM lg_identity_v1 WHERE entity='audit'").all()).toEqual([]);
    expect((await call('/v1/me', guest)).workspaces).toHaveLength(1);
    expect((await call<{ id: string }[]>(students, guest)).map((row) => row.id)).toEqual([
      String(b.id)
    ]);
    await call(second + '/sessions', guest);
  } finally {
    db.close();
  }
});

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'PostgreSQL blocks late identity writes on separate connections',
  async () => {
    const url = process.env.LG_TEST_POSTGRES!;
    const db = await connectPostgresIdentity(url);
    const observer = new Client({ connectionString: url });
    try {
      await observer.connect();
      const { app } = fixture(db.store, () => start);
      const fetch = async (req: Request) => app.fetch(req);
      const { scope } = await erasureContract(db.store, fetch, start);
      expect(
        (
          await observer.query('SELECT id FROM lg_identity_v1 WHERE id=$1 OR learner_id=$1', [
            scope.learnerId
          ])
        ).rows
      ).toEqual([]);

      const { a, workspace } = await client(fetch).setup();
      const learnerId = String(a.id);
      const target = { learnerId, workspaceId: String(workspace.id) };
      const audit: Document<'audit'> = {
        ...target,
        entity: 'audit',
        id: crypto.randomUUID(),
        schemaVersion: 1,
        at: start,
        subject: 'reader',
        action: 'events',
        allowed: true,
        target: 'session'
      };
      // מחזיקים את הנעילה ומכניסים תחילה את המחיקה לתור ואחריה את כתיבת הבקרה.
      await observer.query('BEGIN');
      await observer.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 72451))', [
        learnerId
      ]);
      async function waiting(count: number) {
        for (let i = 0; i < 200; i++) {
          const { rows } = await observer.query(`SELECT COUNT(*)::int AS n FROM pg_locks waiter
          JOIN pg_locks holder USING (locktype, database, classid, objid, objsubid)
          WHERE holder.pid=pg_backend_pid() AND holder.locktype='advisory'
            AND holder.granted AND NOT waiter.granted`);
          if (rows[0].n >= count) return;
          await Bun.sleep(5);
        }
        throw Error('missing identity lock');
      }
      const erase = db.store.beginErasure(target);
      await waiting(1);
      const late = db.store.write(audit, 0);
      await waiting(2);
      await observer.query('COMMIT');
      expect(await erase).toEqual({ ok: true, value: 'started' });
      expect(await late).toEqual({ ok: true, value: false });
      expect(await db.store.finishErasure(target)).toEqual({ ok: true, value: true });
    } finally {
      await observer.end();
      await db.close();
    }
  },
  30_000
);

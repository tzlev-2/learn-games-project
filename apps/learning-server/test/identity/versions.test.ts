import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { connectPostgresIdentity } from 'platform-storage/identity/postgres';
import {
  identitySchemas,
  readIdentity,
  type Document,
  type IdentityStore
} from 'learning-platform/identity';
import { client } from './contract';
import { fixture, start } from './fixture';

function documents() {
  const subject = crypto.randomUUID();
  const id = crypto.randomUUID();
  const created = { subject, at: start };
  const scope = { learnerId: id, workspaceId: id };
  const common = { schemaVersion: 1, id } as const;
  const tokenHash = id.replaceAll('-', '').repeat(2);
  return [
    { ...common, entity: 'workspace', created, name: 'Team', kind: 'organization' },
    {
      ...common,
      schemaVersion: 2,
      entity: 'learner',
      workspaceId: id,
      created,
      nickname: 'One',
      group: null
    },
    {
      ...common,
      entity: 'invitation',
      ...scope,
      tokenHash,
      created,
      email: 'a@example.test',
      role: 'summary',
      expiresAt: start + 10,
      accepted: created,
      revoked: null
    },
    {
      ...common,
      schemaVersion: 2,
      entity: 'pairing',
      codeHash: tokenHash,
      claimHash: tokenHash,
      createdAt: start,
      claimExpiresAt: start + 10,
      approval: null,
      activation: null,
      revoked: null
    },
    { ...common, entity: 'attempts', until: start + 10, count: 1 },
    {
      ...common,
      entity: 'audit',
      ...scope,
      ...created,
      action: 'events',
      allowed: false,
      target: null
    },
    { ...common, entity: 'visibility', ...scope, hidden: ['default-box', 'words-1'] }
  ] satisfies Document[];
}

test('v1 approvals keep their expiry and only v2 accepts explicit null', () => {
  const row = documents().find((doc) => doc.entity === 'pairing')!;
  const approval = {
    subject: row.id, workspaceId: row.id, learnerId: row.id, at: start, expiresAt: start + 50
  };
  const old = { ...row, schemaVersion: 1, approval };
  expect(readIdentity('pairing', old)).toEqual({ ok: true, value: { ...row, approval } });
  expect(old.schemaVersion).toBe(1);
  const permanent = { ...row, approval: { ...approval, expiresAt: null } };
  expect(readIdentity('pairing', permanent).ok).toBe(true);
  expect(readIdentity('pairing', { ...permanent, schemaVersion: 1 }).ok).toBe(false);
  for (const expiresAt of [undefined, start, 0, '']) {
    expect(readIdentity('pairing', { ...row, approval: { ...approval, expiresAt } }).ok).toBe(false);
  }
});

test('hidden collections belong to one learner and are listed once', () => {
  const row = documents().find((doc) => doc.entity === 'visibility')!;
  expect(readIdentity('visibility', { ...row, hidden: [] }).ok).toBe(true);
  for (const bad of [
    { ...row, id: 'other' },
    { ...row, hidden: ['a', 'a'] },
    { ...row, hidden: ['a/b'] },
    { ...row, hidden: null },
    { ...row, hidden: Array.from({ length: 1001 }, (_, i) => 'c' + i) }
  ])
    expect(readIdentity('visibility', bad).ok).toBe(false);
});

async function versions(store: IdentityStore) {
  const samples = documents();
  expect(Object.keys(identitySchemas[1]).sort()).toEqual(samples.map((s) => s.entity).sort());
  for (const doc of samples) {
    const { schemaVersion, ...withoutVersion } = doc;
    const entity = doc.entity;
    const valid = { ok: true, value: doc } as const;
    expect(readIdentity(entity, doc)).toEqual(valid);
    expect(readIdentity(entity, JSON.parse(JSON.stringify(doc)))).toEqual(valid);
    for (const bad of [
      withoutVersion,
      { ...doc, schemaVersion: doc.schemaVersion + 1 },
      { ...doc, schemaVersion: '1' },
      { ...doc, unknown: true },
      { ...doc, id: '' },
      null
    ])
      expect(readIdentity(entity, bad).ok).toBe(false);
    expect(await store.write(doc, 0)).toEqual({ ok: true, value: true });
    expect(await store.write(doc, 0)).toEqual({ ok: true, value: false });
    expect(await store.get(entity, doc.id)).toEqual({
      ok: true,
      value: { revision: 1, value: doc }
    });
    expect(await store.get(entity, doc.id)).toEqual({
      ok: true,
      value: { revision: 1, value: doc }
    });
  }
}

test('schema readers and storage round trips cover every identity document', async () => {
  const db = new Database(':memory:');
  try {
    await versions(sqliteIdentity(db));
    const store = sqliteIdentity(db);
    const all = db
      .query<
        { entity: Document['entity']; payload: string },
        []
      >('SELECT entity, payload FROM lg_identity_v1')
      .all();
    for (const { entity, payload } of all) {
      const doc: Document = JSON.parse(payload);
      for (const damaged of ['{', '{}', JSON.stringify({ ...doc, schemaVersion: doc.schemaVersion + 1 })]) {
        db.run('UPDATE lg_identity_v1 SET payload=? WHERE entity=? AND id=?', [
          damaged,
          entity,
          doc.id
        ]);
        expect((await store.get(entity, doc.id)).ok).toBe(false);
        expect((await store.write(doc, 1)).ok).toBe(false);
        expect(
          db
            .query('SELECT payload,revision FROM lg_identity_v1 WHERE entity=? AND id=?')
            .get(entity, doc.id)
        ).toEqual({ payload: damaged, revision: 1 });
      }
    }
  } finally {
    db.close();
  }
});

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'PostgreSQL schema readers and repeated migration',
  async () => {
    const db = await connectPostgresIdentity(process.env.LG_TEST_POSTGRES!);
    try {
      await versions(db.store);
    } finally {
      await db.close();
    }
  },
  30_000
);

test('HTTP refuses future, malformed or misindexed grants without overwriting them', async () => {
  const db = new Database(':memory:');
  try {
    const store = sqliteIdentity(db);
    const { app } = fixture(store, () => start);
    const { owner, guest, call, setup, invite, acceptPath } = client(async (req) => app.fetch(req));
    const { first } = await setup();
    const { id, token } = await invite(first, 'summary', start + 60_000);
    const read = db.query<{ payload: string; revision: number }, [string]>(
      'SELECT payload, revision FROM lg_identity_v1 WHERE id=?'
    );
    const original = read.get(id)!;
    const wire = JSON.parse(original.payload);
    for (const [payload, status] of [
      [JSON.stringify({ ...wire, schemaVersion: 2 }), 422],
      [JSON.stringify({ ...wire, role: 'owner' }), 500],
      [JSON.stringify({ ...wire, learnerId: 'other' }), 500],
      ['{', 500]
    ] as const) {
      db.run('UPDATE lg_identity_v1 SET payload=? WHERE id=?', [payload, id]);
      await call(acceptPath, guest, 'POST', { token }, status);
      await call(first + '/invitations/' + id, owner, 'DELETE', undefined, status);
      expect(read.get(id)).toEqual({ payload, revision: 1 });
    }
  } finally {
    db.close();
  }
});

import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { connectPostgresIdentity } from 'platform-storage/identity/postgres';
import { identityContract } from './contract';
import { fixture, start } from './fixture';

test('SQLite identity and existing learning routes', async () => {
  const db = new Database(':memory:');
  try {
    const { app } = fixture(sqliteIdentity(db), () => start);
    const { summary, device, request } = await identityContract(
      async (req) => app.fetch(req),
      start
    );
    const rows = db
      .query<{ entity: string; payload: string }, []>('SELECT entity,payload FROM lg_identity_v1')
      .all();
    const combined = JSON.stringify(rows);
    for (const token of [summary.token, String(device.token), request.claimToken])
      expect(combined).not.toContain(token);
    const audit = rows.filter((r) => r.entity === 'audit').map((r) => JSON.parse(r.payload));
    expect(audit.some((entry) => entry.allowed && entry.action === 'typing')).toBe(true);
    expect(audit.some((entry) => !entry.allowed && entry.action === 'events')).toBe(true);
    expect(audit.some((entry) => !entry.allowed && entry.action === 'manage')).toBe(true);
    expect(JSON.stringify(audit)).not.toMatch(
      /nickname|word\.edit|"abc"|added|example\.test|token/i
    );
  } finally {
    db.close();
  }
});

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'PostgreSQL identity and existing learning routes',
  async () => {
    const db = await connectPostgresIdentity(process.env.LG_TEST_POSTGRES!);
    try {
      const { app } = fixture(db.store, () => start);
      await identityContract(async (req) => app.fetch(req), start);
    } finally {
      await db.close();
    }
  },
  30_000
);

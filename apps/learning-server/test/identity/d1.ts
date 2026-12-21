import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { identityMigrations } from '../../../../packages/platform-storage/src/identity/migration.ts';
import { client, identityContract } from './contract.ts';

const result = await build({
  entryPoints: ['test/identity/worker.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  write: false
});
const mf = new Miniflare({
  modules: true,
  compatibilityDate: '2026-03-01',
  script: result.outputFiles[0].text,
  d1Databases: ['IDENTITY_DB']
});
try {
  const db = await mf.getD1Database('IDENTITY_DB');
  for (let pass = 0; pass < 2; pass++)
    for (const migration of identityMigrations)
      for (const sql of migration.statements) await db.prepare(sql).run();
  const fetch = async (req: Request) => {
    const response = await mf.dispatchFetch(req.url, {
      method: req.method,
      headers: Object.fromEntries(req.headers.entries()),
      body: req.body ? await req.text() : undefined
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries())
    });
  };
  await identityContract(fetch, 1_800_000_000_000);
  const { setup, call, owner } = client(fetch);
  const { students, a } = await setup();
  for (const [payload, status] of [
    ['{"schemaVersion":2}', 422],
    ['{', 500]
  ] as const) {
    await db
      .prepare("UPDATE lg_identity_v1 SET payload=? WHERE entity='learner' AND id=?")
      .bind(payload, a.id)
      .run();
    await call(students, owner, 'GET', undefined, status);
    assert.equal(
      await db
        .prepare("SELECT payload FROM lg_identity_v1 WHERE entity='learner' AND id=?")
        .bind(a.id)
        .first('payload'),
      payload
    );
  }
  console.log('D1 identity contract OK');
} finally {
  await mf.dispose();
}

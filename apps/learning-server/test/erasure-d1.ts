import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import {
  checkpoints,
  migrations,
  positions,
  tables
} from '../../../packages/platform-storage/src/migration.ts';

const result = await build({
  entryPoints: ['test/erasure-worker.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  external: ['node:assert/strict'],
  write: false
});
const mf = new Miniflare({
  modules: true,
  compatibilityDate: '2026-03-01',
  compatibilityFlags: ['nodejs_compat'],
  script: result.outputFiles[0].text,
  d1Databases: ['CONTENT', 'TRACKING']
});
try {
  const content = await mf.getD1Database('CONTENT');
  const tracking = await mf.getD1Database('TRACKING');
  for (const [db, domain] of [
    [content, 'content'],
    [tracking, 'tracking']
  ] as const) {
    for (const step of migrations(domain))
      for (const sql of step.statements) await db.prepare(sql).run();
  }
  const response = await mf.dispatchFetch('http://localhost/');
  assert.equal(await response.text(), 'OK');
  for (const table of [tables.content, tables.tracking, positions, checkpoints]) {
    const db = table === tables.content ? content : tracking;
    const count = await db
      .prepare(
        `SELECT COUNT(*) AS n FROM ${table}
      WHERE workspace_id='here' AND learner_id='student'`
      )
      .first('n');
    assert.equal(count, 0);
  }
  console.log('Isolated D1 erasure contract OK');
} finally {
  await mf.dispose();
}

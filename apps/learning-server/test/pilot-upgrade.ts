import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { identityMigrations } from '../../../packages/platform-storage/src/identity/migration.ts';
import { migrations } from '../../../packages/platform-storage/src/migration.ts';

// משחזרים את מבנה הניסוי הקודם על שלושה מסדי בדיקה מקומיים בלבד.
const mf = new Miniflare({
  modules: true,
  script: 'export default { fetch() { return new Response(null); } }',
  compatibilityDate: '2026-03-05',
  d1Databases: ['identity', 'content', 'tracking']
});
try {
  for (const [domain, steps, previous] of [
    ['identity', identityMigrations, 1],
    ['content', migrations('content'), 1],
    ['tracking', migrations('tracking'), 2]
  ] as const) {
    const db = await mf.getD1Database(domain);
    const table = 'lg_' + domain + '_v1';
    const old = steps.filter((s) => s.version <= previous);
    const changes = steps.filter((s) => s.version > previous);
    assert.deepEqual(
      changes.map((s) => s.version),
      [previous + 1]
    );
    for (const step of old) for (const sql of step.statements) await db.prepare(sql).run();
    const insert =
      domain === 'identity'
        ? "INSERT INTO lg_identity_v1(entity,id,revision,payload) VALUES ('learner',?1,1,?2)"
        : 'INSERT INTO ' + table + " VALUES ('w','l',?1,1,?2)";
    await db.prepare(insert).bind('old', 'sample-1').run();
    const columns = () => db.prepare('PRAGMA table_info(' + table + ')').raw();
    const before = await columns();
    const additions = changes.flatMap((step) => [...step.statements]);
    for (const sql of additions)
      assert.match(sql, /^CREATE (TABLE|INDEX) IF NOT EXISTS lg_[a-z0-9_]+ /);
    for (let run = 0; run < 2; run++) {
      const results = await db.batch(additions.map((sql) => db.prepare(sql)));
      assert.ok(results.every((result) => result.success));
      assert.deepEqual(await columns(), before);
      assert.equal(await db.prepare('SELECT payload FROM ' + table).first('payload'), 'sample-1');
    }
    // כל עוד אין כתיבות בפורמט החדש, הקוד הקודם עדיין רואה את אותו מבנה.
    await db.prepare(insert).bind('next', 'sample-2').run();
    assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM ' + table).first('n'), 2);
    console.log(domain, previous, '->', previous + 1, 'additive upgrade and replay OK');
  }
} finally {
  await mf.dispose();
}

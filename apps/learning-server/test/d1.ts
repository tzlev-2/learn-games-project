import { Miniflare } from 'miniflare';
import { build } from 'esbuild';
import { access, contract } from './contract.ts';
import assert from 'node:assert/strict';
import {
  migrationV1,
  migrations,
  positions,
  checkpoints,
  tables
} from '../../../packages/platform-storage/src/migration.ts';

const device = crypto.randomUUID();
const demo = {
  token: device,
  actor: {
    subject: 'client',
    workspaceId: 'old',
    learners: ['a'],
    permissions: ['learning.record', 'learning.events.read']
  }
};
const result = await build({
  entryPoints: ['src/worker.ts'],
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
  bindings: { LG_ACCESS: JSON.stringify([...JSON.parse(access), demo]), LG_LOCAL_DEMO: '1' },
  d1Databases: ['DB', 'TRACKING_DB']
});
try {
  const publicResponse = await mf.dispatchFetch('https://worker.example/health');
  if (publicResponse.status !== 503) throw Error('Public demo access');
  const catalog = await mf.getD1Database('DB');
  const ledger = await mf.getD1Database('TRACKING_DB');
  await catalog.prepare(migrationV1('content')).run();
  await ledger.prepare(migrationV1('tracking')).run();
  const event = (sequence: number) => ({
    id: 'id' + sequence,
    sequence,
    at: 1,
    type: 'word.completed',
    data: { word: 'demo', beginner: false }
  });
  const pack = (sequence: number) => ({
    schemaVersion: 1,
    gameId: 'wordys-game',
    skillId: 'spelling',
    events: [event(sequence)]
  });
  const original = JSON.stringify({ subject: 'client', receivedAt: 1, value: pack(1) });
  await ledger
    .prepare("INSERT INTO lg_tracking_v1 VALUES ('old','a','s',1,?)")
    .bind(original)
    .run();
  for (let pass = 0; pass < 2; pass++) {
    for (const step of migrations('content'))
      for (const sql of step.statements) await catalog.prepare(sql).run();
    for (const step of migrations('tracking'))
      for (const sql of step.statements) await ledger.prepare(sql).run();
  }
  await contract(async (req) => {
    const response = await mf.dispatchFetch(req.url, {
      method: req.method,
      headers: Object.fromEntries(req.headers.entries()),
      body: req.method === 'GET' ? undefined : await req.text()
    });
    return new Response(await response.text(), { status: response.status });
  });
  const receive = (sequence: number) =>
    mf.dispatchFetch('http://localhost/v1/workspaces/old/learners/a/sessions/s/events', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + device, 'content-type': 'application/json' },
      body: JSON.stringify(pack(sequence))
    });
  async function counts() {
    return Promise.all(
      [tables.tracking, positions, checkpoints].map((table) =>
        ledger.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE workspace_id='old'`).first('n')
      )
    );
  }
  assert.equal((await receive(1)).status, 200);
  assert.deepEqual(await counts(), [1, 1, 1]);
  assert.equal(
    await ledger
      .prepare("SELECT payload FROM lg_tracking_v1 WHERE workspace_id='old'")
      .first('payload'),
    original
  );
  // גם אם הכתיבה ליומן השפיעה על אפס שורות אין לקדם את האינדקס או את הנקודה.
  await ledger
    .prepare(
      `CREATE TRIGGER ignore_test BEFORE INSERT ON ${tables.tracking}
    BEGIN SELECT RAISE(IGNORE); END`
    )
    .run();
  assert.equal((await receive(2)).status, 409);
  assert.deepEqual(await counts(), [1, 1, 1]);
  await ledger.prepare('DROP TRIGGER ignore_test').run();
  // כשל בסוף העסקה מבטל גם את שתי ההוספות שכבר הצליחו.
  await ledger
    .prepare(
      `CREATE TRIGGER abort_test BEFORE INSERT ON ${checkpoints}
    BEGIN SELECT RAISE(ABORT,'test'); END`
    )
    .run();
  assert.equal((await receive(2)).status, 503);
  assert.deepEqual(await counts(), [1, 1, 1]);
  await ledger.prepare('DROP TRIGGER abort_test').run();
  for (const table of [positions, checkpoints]) {
    await ledger
      .prepare(
        `CREATE TRIGGER ignored_projection BEFORE INSERT ON ${table}
      BEGIN SELECT RAISE(IGNORE); END`
      )
      .run();
    assert.equal((await receive(2)).status, 503);
    assert.deepEqual(await counts(), [1, 1, 1]);
    await ledger.prepare('DROP TRIGGER ignored_projection').run();
  }
  await receive(2);
  assert.deepEqual(await (await receive(2)).json(), {
    ok: true,
    value: { accepted: 0, duplicates: 1, nextSequence: 3 }
  });
  assert.deepEqual(await counts(), [2, 2, 2]);
  await ledger
    .prepare(
      `UPDATE ${checkpoints} SET payload='{"schemaVersion":2}' WHERE workspace_id='old' AND revision=2`
    )
    .run();
  assert.deepEqual(await (await receive(3)).json(), { ok: false, reason: 'future' });
  assert.deepEqual(await counts(), [2, 2, 2]);
  console.log('D1 / workerd OK');
} finally {
  await mf.dispose();
}

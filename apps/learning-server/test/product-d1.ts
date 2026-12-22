import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { build } from 'esbuild';
import { client } from './identity/contract.ts';
import { png } from './media/fixtures.ts';
import { identityMigrations } from '../../../packages/platform-storage/src/identity/migration.ts';
import { migrations } from '../../../packages/platform-storage/src/migration.ts';
import { privacyContract } from './privacy/contract.ts';

const result = await build({
  entryPoints: ['test/product-worker.ts'],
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
  d1Databases: ['IDENTITY', 'CONTENT', 'TRACKING'],
  r2Buckets: ['MEDIA']
});
try {
  for (const [name, steps] of [
    ['IDENTITY', identityMigrations],
    ['CONTENT', migrations('content')],
    ['TRACKING', migrations('tracking')]
  ] as const) {
    const db = await mf.getD1Database(name);
    for (const step of steps) for (const sql of step.statements) await db.prepare(sql).run();
  }
  async function send(req: Request) {
    const response = await mf.dispatchFetch(req.url, {
      method: req.method,
      headers: Object.fromEntries(req.headers),
      body: req.body ? await req.arrayBuffer() : undefined
    });
    return new Response(await response.arrayBuffer(), {
      status: response.status,
      headers: Object.fromEntries(response.headers)
    });
  }
  const { setup, owner, cookie, bearer, call, pairing, claimPath } = client(send);
  const { w, first, second } = await setup();
  const upload = await send(
    new Request('http://localhost' + w + '/media', {
      method: 'POST',
      headers: { ...cookie(owner), 'content-type': 'image/png' },
      body: png
    })
  );
  assert.equal(upload.status, 200);
  const { value: image } = (await upload.json()) as { value: { key: string; version: string } };
  const content = { id: 'lesson', revision: 1 };
  const version = { schemaVersion: 1, expectedRevision: 0 };
  await call(w + '/content/lesson', owner, 'PUT', {
    ...version,
    title: 'Lesson',
    items: [{ type: 'word', id: 'a', text: 'word', image }]
  });
  await call(first + '/content/lesson/assign', owner, 'POST', { ...version, source: content });
  const { code, claimToken } = await pairing();
  const { id } = await call(first + '/devices', owner, 'POST', { code });
  const { token } = await call<{ token: string }>(claimPath, null, 'POST', { claimToken });
  const headers = bearer(token);
  assert.equal((await call('/v1/device', headers)).expiresAt, null);
  const media = '/media/' + image.key + '/' + image.version + '?contentId=lesson&revision=1';
  const file = async (root: string) =>
    send(new Request('http://localhost' + root + media, { headers }));
  assert.deepEqual(new Uint8Array(await (await file(first)).arrayBuffer()), png);
  assert.equal((await file(second)).status, 403);
  const session = first + '/sessions/day';
  const activity = {
    schemaVersion: 1,
    gameId: 'wordys-game',
    skillId: 'spelling',
    events: [
      {
        id: 'first',
        type: 'word.started',
        at: 10,
        sequence: 1,
        data: { word: 'word', beginner: false }
      }
    ]
  };
  await call(session + '/events', headers, 'POST', activity, 400);
  const batch = { ...activity, content };
  assert.equal((await call(session + '/events', headers, 'POST', batch)).accepted, 1);
  assert.equal((await call(session + '/events', headers, 'POST', batch)).duplicates, 1);
  const report = await call(session + '/summary', owner);
  assert.deepEqual(report.content, content);
  assert.equal(report.count, 1);
  assert.equal(report.evaluatorVersion, 1);
  const attempts = first + '/sessions/letters';
  const event = {
    id: 'one',
    sequence: 1,
    type: 'question.attempt',
    at: 22,
    data: {
      question: 'q1',
      target: 'b__none',
      selected: 'ba',
      correct: false,
      attempt: 1,
      elapsedMs: 21,
      boardVersion: 1,
      board: JSON.stringify(['b__none', 'ba', 'ga']),
      voice: true,
      grid: '2x3'
    }
  };
  const letters = {
    schemaVersion: 1,
    gameId: 'find-letter-game',
    skillId: 'letter-recognition',
    events: [event]
  };
  for (const invalid of [
    { ...letters, content },
    { ...letters, gameId: 'wordys-game' },
    { ...letters, skillId: 'reading-baseline' },
    { ...letters, gameId: 'lotto-game', skillId: 'pair-matching' },
    { ...letters, events: [{ ...event, data: { ...event.data, board: undefined } }] },
    { ...letters, events: [{ ...event, data: { ...event.data, correct: true } }] }
  ])
    await call(attempts + '/events', headers, 'POST', invalid, 400);
  await call(second + '/sessions/letters/events', headers, 'POST', letters, 403);
  assert.equal((await call(attempts + '/events', headers, 'POST', letters)).accepted, 1);
  assert.equal((await call(attempts + '/events', headers, 'POST', letters)).duplicates, 1);
  const correction = {
    ...event,
    at: 100,
    sequence: 2,
    id: 'two',
    data: { ...event.data, elapsedMs: 99, attempt: 2, selected: 'b__none', correct: true }
  };
  const fixed = { ...letters, events: [correction] };
  assert.equal((await call(attempts + '/events', headers, 'POST', fixed)).accepted, 1);
  assert.equal((await call(attempts + '/summary', owner)).count, 2);
  assert.equal((await call(attempts + '/summary', owner)).content, undefined);
  await call(first + '/devices/' + id, owner, 'DELETE');
  await call(attempts + '/events', headers, 'POST', letters, 401);
  assert.equal((await file(first)).status, 401);
  await call(session + '/events', headers, 'POST', batch, 401);
  const { scope, unique } = await privacyContract(send);
  for (const [name, tables] of [
    ['IDENTITY', ['lg_identity_v1']],
    ['CONTENT', ['lg_content_v1']],
    ['TRACKING', ['lg_tracking_v1', 'lg_tracking_positions_v1', 'lg_tracking_checkpoints_v1']]
  ] as const) {
    const database = await mf.getD1Database(name);
    for (const table of tables) {
      const where =
        name === 'IDENTITY' ? 'learner_id=?1 OR id=?1 OR instr(payload,?1)>0' : 'learner_id=?1';
      assert.equal(
        await database
          .prepare('SELECT 1 FROM ' + table + ' WHERE ' + where)
          .bind(scope.learnerId)
          .first(),
        null
      );
    }
  }
  const bucket = await mf.getR2Bucket('MEDIA');
  assert.ok(!(await bucket.list()).objects.some((entry) => entry.key.includes(unique.key)));
  console.log('Isolated D1 stores, R2, pairing, replay, report, revocation and erasure OK');
} finally {
  await mf.dispose();
}

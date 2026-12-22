import assert from 'node:assert/strict';
import { Miniflare, Response as WorkerResponse } from 'miniflare';
import { build } from 'esbuild';
import { generateKeyPair, exportJWK, SignJWT } from 'jose';
import { identityMigrations } from '../../../packages/platform-storage/src/identity/migration.ts';
import { migrations } from '../../../packages/platform-storage/src/migration.ts';

const issuer = 'https://test-issuer.cloudflareaccess.com';
const audience = 'learning-test';
const teacher = 'https://teacher.example.test';
const game = 'https://game.example.test';
const { publicKey, privateKey } = await generateKeyPair('RS256');
const key = { ...(await exportJWK(publicKey)), kid: 'test' };
async function identity(subject: string, aud = audience) {
  return new SignJWT({ type: 'app', email: subject + '@example.test' })
    .setProtectedHeader({ alg: 'RS256', kid: key.kid })
    .setSubject(subject)
    .setIssuer(issuer)
    .setAudience(aud)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);
}

const bundle = await build({
  // Miniflare מגדיר Host של שרת הבדיקה גם כשהכתובת המדומה חיצונית.
  stdin: {
    resolveDir: process.cwd(),
    contents: `import worker from './src/cloudflare/worker.ts';
      export default { fetch(request, env) {
        const input = new Request(request);
        input.headers.set('Host', new URL(input.url).host);
        return worker.fetch(input, env);
      }};`
  },
  bundle: true,
  format: 'esm',
  platform: 'browser',
  write: false,
  target: 'es2022'
});
const mf = new Miniflare({
  modules: true,
  compatibilityDate: '2026-03-05',
  script: bundle.outputFiles[0].text,
  bindings: {
    ACCESS_AUD: audience,
    ACCESS_ISSUER: issuer,
    GAME_ORIGIN: game,
    TEACHER_ORIGIN: teacher,
    DEVICE_LIFETIME_MS: 'until-revoked'
  },
  d1Databases: ['IDENTITY', 'TRACKING', 'CONTENT'],
  r2Buckets: ['MEDIA'],
  serviceBindings: {
    ASSETS: async (req) => new WorkerResponse(new URL(req.url).pathname)
  },
  outboundService: async (req) => {
    assert.equal(req.url, issuer + '/cdn-cgi/access/certs');
    return WorkerResponse.json({ keys: [key] });
  }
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
  async function send(origin: string, path: string, token?: string, body?: object) {
    return mf.dispatchFetch(origin + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'manual',
      headers: {
        origin,
        'content-type': 'application/json',
        ...(token && { 'cf-access-jwt-assertion': token })
      },
      body: body ? JSON.stringify(body) : undefined
    });
  }
  const owner = await identity('owner');
  const visitor = await identity('visitor');
  assert.equal(await (await send(teacher, '/')).text(), '/teacher/index.html');
  assert.equal(await (await send(game, '/select')).text(), '/game/index.html');
  assert.equal((await send(game, '/api/auth/sign-in/social', undefined, {})).status, 403);
  assert.equal((await send(teacher, '/v1/me')).status, 401);
  assert.equal((await send(teacher, '/v1/me', await identity('owner', 'another-app'))).status, 401);
  assert.equal((await send(game, '/v1/me', owner)).status, 403);
  assert.equal((await send(teacher, '/v1/login', owner)).headers.get('location'), teacher + '/');
  assert.equal((await send(teacher, '/wordys')).headers.get('location'), game + '/select');
  assert.equal(
    (await send(teacher, '/find-letter')).headers.get('location'),
    game + '/find-letter/'
  );
  assert.equal((await send(game, '/find-letter')).headers.get('location'), '/find-letter/');
  for (const route of ['', 'settings', 'play', 'assessment']) {
    assert.equal(await (await send(game, '/find-letter/' + route)).text(), '/letters/index.html');
  }
  for (const file of [
    '_app/immutable/entry/start.js',
    'service-worker.js',
    'manifest.webmanifest',
    'icon-192.png',
    'icon-512.png'
  ]) {
    assert.equal(await (await send(game, '/find-letter/' + file)).text(), '/letters/' + file);
    assert.equal((await send(teacher, '/find-letter/' + file)).status, 404);
  }
  for (const route of ['v1/me', 'api/auth/sign-in/social', 'select', 'missing.js', 'game']) {
    assert.equal((await send(game, '/find-letter/' + route)).status, 404);
  }
  const user = (await (await send(teacher, '/v1/me', owner)).json()) as {
    value: { subject: string };
  };
  assert.equal(user.value.subject, 'access:owner');
  const workspace = (await (
    await send(teacher, '/v1/workspaces', owner, {
      name: 'pilot',
      kind: 'personal'
    })
  ).json()) as { value: { id: string } };
  const path = '/v1/workspaces/' + workspace.value.id + '/learners';
  const learner = await send(teacher, path, owner, { nickname: 'test' });
  assert.equal(learner.status, 200);
  assert.equal((await send(teacher, path, visitor)).status, 403);
  const { value: student } = (await learner.json()) as { value: { id: string } };
  const devices = path + '/' + student.id + '/devices';
  const request = await send(game, '/v1/pairings', undefined, {});
  const { value: challenge } = (await request.json()) as {
    value: { code: string; claimToken: string; expiresAt: number };
  };
  assert.ok(challenge.expiresAt > Date.now());
  const approval = await send(teacher, devices, owner, { code: challenge.code });
  assert.equal(approval.status, 200);
  const claim = await send(game, '/v1/pairings/claim', undefined, {
    claimToken: challenge.claimToken
  });
  const { value: grant } = (await claim.json()) as {
    value: { token: string; expiresAt: number | null; deviceId: string };
  };
  assert.equal(grant.expiresAt, null);
  const check = () =>
    mf.dispatchFetch(game + '/v1/device', {
      headers: { origin: game, authorization: 'Bearer ' + grant.token }
    });
  assert.equal((await check()).status, 200);
  const revoked = await mf.dispatchFetch(teacher + devices + '/' + grant.deviceId, {
    method: 'DELETE',
    headers: { origin: teacher, 'cf-access-jwt-assertion': owner }
  });
  assert.equal(revoked.status, 200);
  assert.equal((await check()).status, 401);
  assert.equal((await send(teacher, '/v1/pairings', owner, {})).status, 403);
  console.log('Pilot identity, routing, learner scope and device separation OK');
} finally {
  await mf.dispose();
}

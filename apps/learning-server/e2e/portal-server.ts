import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { build } from 'esbuild';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Miniflare, Response as WorkerResponse, type Request as WorkerRequest } from 'miniflare';
import { identityMigrations } from '../../../packages/platform-storage/src/identity/migration.ts';
import { migrations } from '../../../packages/platform-storage/src/migration.ts';
import { deployment } from '../src/cloudflare/environments.ts';

/**
 * הרכבה מקומית של הייצור: הפורטל, שני משחקי Pages ושרת הלמידה, עם חיבור השירות ביניהם.
 * רצה ב־Node כי Miniflare אינו נתמך ב־Bun. המפתחות והמסדים זמניים.
 */
const apps = resolve(import.meta.dirname, '../..');
const issuer = 'https://test-issuer.cloudflareaccess.com';
const audience = 'a'.repeat(64);
const config = deployment('production', {
  ids: { identity: '1', content: '2', tracking: '3' },
  issuer,
  audience,
  deviceLifetime: 'until-revoked'
});
const { publicKey, privateKey } = await generateKeyPair('RS256');
const key = { ...(await exportJWK(publicKey)), kid: 'test' };
const token = (subject: string) =>
  new SignJWT({ type: 'app', email: subject + '@example.test' })
    .setProtectedHeader({ alg: 'RS256', kid: 'test' })
    .setSubject(subject)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(privateKey);

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
const files = (root: string) => async (request: WorkerRequest) => {
  const file = join(root, decodeURIComponent(new URL(request.url).pathname));
  try {
    if (!file.startsWith(root)) throw Error();
    return new WorkerResponse(await readFile(file), {
      headers: { 'content-type': types[extname(file)] ?? 'application/octet-stream' }
    });
  } catch {
    return new WorkerResponse(null, { status: 404 });
  }
};
async function script(entry: string) {
  const { outputFiles } = await build({
    entryPoints: [entry],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    external: ['node:*', 'cloudflare:*'],
    write: false
  });
  return outputFiles[0].text;
}
const page = async (name: string, app: string, output: string) => ({
  name,
  modules: true as const,
  script: await script(join(apps, app, output, '_worker.js')),
  compatibilityDate: '2026-03-05',
  compatibilityFlags: ['nodejs_compat']
});

const games = {
  'lg-wordys': ['wordys-game', '.svelte-kit/cloudflare-lg'],
  'lg-find-letter': ['find-letter-game', '.svelte-kit/cloudflare-lg']
} as const;
const upstream = async (request: WorkerRequest): Promise<WorkerResponse> => {
  const { hostname } = new URL(request.url);
  const name = hostname.replace(/\.pages\.dev$/, '');
  if (hostname.endsWith('.pages.dev') && Object.hasOwn(games, name))
    return (await mf.getWorker(name)).fetch(request.url, request as never) as never;
  return new WorkerResponse(null, { status: 502 });
};
const mf: Miniflare = new Miniflare({
  port: 0,
  https: true,
  workers: [
    {
      ...(await page('portal', 'main', '.svelte-kit/cloudflare')),
      routes: ['learn-games.tzlev.ovh/*'],
      serviceBindings: {
        LEARNING: 'learning',
        ASSETS: files(join(apps, 'main/.svelte-kit/cloudflare'))
      },
      outboundService: upstream
    },
    {
      name: 'learning',
      modules: true,
      script: await script(join(apps, 'learning-server/src/cloudflare/worker.ts')),
      compatibilityDate: config.compatibility_date,
      routes: [config.routes[0].pattern + '/*'],
      bindings: config.vars,
      d1Databases: ['IDENTITY', 'CONTENT', 'TRACKING'],
      r2Buckets: ['MEDIA'],
      ratelimits: { PAIRING_LIMIT: { simple: config.ratelimits[0].simple } },
      serviceBindings: {
        // בפריסה הנכסים מועתקים לתיקיית teacher.
        ASSETS: (request: WorkerRequest) => {
          const url = new URL(request.url);
          url.pathname = url.pathname.replace(/^\/teacher/, '');
          return files(join(apps, 'teacher-dashboard/build'))({ url: url.href } as WorkerRequest);
        }
      },
      outboundService: () => WorkerResponse.json({ keys: [key] })
    },
    ...(await Promise.all(
      Object.entries(games).map(async ([name, [app, output]]) => ({
        ...(await page(name, app, output)),
        serviceBindings: { ASSETS: files(join(apps, app, output)) }
      }))
    ))
  ]
} as ConstructorParameters<typeof Miniflare>[0]);
const url = await mf.ready;
for (const [name, steps] of [
  ['IDENTITY', identityMigrations],
  ['CONTENT', migrations('content')],
  ['TRACKING', migrations('tracking')]
] as const) {
  const db = await mf.getD1Database(name, 'learning');
  for (const step of steps) for (const sql of step.statements) await db.prepare(sql).run();
}
console.log(
  JSON.stringify({
    port: Number(url.port),
    owner: await token('owner'),
    viewer: await token('viewer')
  })
);
process.on('SIGTERM', () => void mf.dispose().then(() => process.exit(0)));

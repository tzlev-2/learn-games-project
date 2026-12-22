import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type } from 'arktype';
import { lifetimeSetting } from '../identity/lifetime';

// הגדרות פרטיות של הפריסה מגיעות מהסביבה ולא נכנסות למאגר או לנכסי הדפדפן.
const settings = type({
  LG_IDENTITY_ID: 'string.uuid',
  LG_CONTENT_ID: 'string.uuid',
  LG_TRACKING_ID: 'string.uuid',
  LG_WORKERS_SUBDOMAIN: /^[a-z0-9][a-z0-9-]*$/,
  LG_ACCESS_ISSUER: /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/,
  LG_ACCESS_AUD: /^[a-f0-9]{64}$/,
  LG_DEVICE_LIFETIME_MS: lifetimeSetting
});
const env = process.env;
if (!settings.allows(env)) throw new Error('Missing or invalid pilot settings');

const worker = 'learn-games-test';
const domain = 'test.learn-games.tzlev.ovh';
const ids = [env.LG_IDENTITY_ID, env.LG_CONTENT_ID, env.LG_TRACKING_ID];
if (new Set(ids).size !== 3) throw new Error('Separate pilot databases required');
const config = {
  name: worker,
  main: '../../src/cloudflare/worker.ts',
  compatibility_date: '2026-03-05',
  workers_dev: true,
  preview_urls: false,
  routes: [{ pattern: domain, custom_domain: true }],
  assets: {
    directory: './assets',
    binding: 'ASSETS',
    run_worker_first: true,
    html_handling: 'none'
  },
  d1_databases: ['identity', 'content', 'tracking'].map((name, i) => ({
    binding: name.toUpperCase(),
    database_name: worker + '-' + name,
    database_id: ids[i]
  })),
  r2_buckets: [{ binding: 'MEDIA', bucket_name: worker + '-media' }],
  vars: {
    ACCESS_ISSUER: env.LG_ACCESS_ISSUER,
    ACCESS_AUD: env.LG_ACCESS_AUD,
    DEVICE_LIFETIME_MS: env.LG_DEVICE_LIFETIME_MS,
    TEACHER_ORIGIN: 'https://' + domain,
    GAME_ORIGIN: 'https://' + worker + '.' + env.LG_WORKERS_SUBDOMAIN + '.workers.dev'
  }
};
const root = join(import.meta.dir, '../..');
const output = join(root, '.localappdata/cloudflare');
const assets = join(output, 'assets');
await rm(assets, { recursive: true, force: true });
await mkdir(assets, { recursive: true });
for (const [site, app] of [
  ['teacher', 'teacher-dashboard'],
  ['game', 'wordys-game'],
  ['letters', 'find-letter-game']
]) {
  const dir = join(root, '..', app, 'build');
  const html = await readFile(join(dir, 'index.html'), 'utf8');
  const base = site === 'letters' ? '/find-letter' : '';
  if (!html.includes('"' + base + '/_app/immutable/entry/'))
    throw new Error('Unexpected base for ' + site);
  if (site !== 'teacher') await readFile(join(dir, 'service-worker.js'));
  await cp(dir, join(assets, site), {
    recursive: true,
    filter: (path) => !path.endsWith('.map')
  });
}
await writeFile(join(output, 'wrangler.json'), JSON.stringify(config, null, 2), { mode: 0o600 });

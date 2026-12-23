import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type } from 'arktype';
import { lifetimeSetting } from '../identity/lifetime';
import { deployment, environmentName, environments } from './environments';

// הגדרות פרטיות של הפריסה מגיעות מהסביבה ולא נכנסות למאגר או לנכסי הדפדפן.
const settings = type({
  LG_ENV: 'string',
  LG_IDENTITY_ID: 'string.uuid',
  LG_CONTENT_ID: 'string.uuid',
  LG_TRACKING_ID: 'string.uuid',
  'LG_WORKERS_SUBDOMAIN?': /^[a-z0-9][a-z0-9-]*$/,
  LG_ACCESS_ISSUER: /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/,
  LG_ACCESS_AUD: /^[a-f0-9]{64}$/,
  LG_DEVICE_LIFETIME_MS: lifetimeSetting
});
const env = process.env;
if (!settings.allows(env)) throw new Error('Missing or invalid deployment settings');
const name = environmentName(env.LG_ENV);
const config = deployment(name, {
  ids: { identity: env.LG_IDENTITY_ID, content: env.LG_CONTENT_ID, tracking: env.LG_TRACKING_ID },
  issuer: env.LG_ACCESS_ISSUER,
  audience: env.LG_ACCESS_AUD,
  deviceLifetime: env.LG_DEVICE_LIFETIME_MS,
  workersSubdomain: env.LG_WORKERS_SUBDOMAIN
});
const { portal } = environments[name];
const root = join(import.meta.dir, '../..');
const output = join(root, '.localappdata/cloudflare');
const assets = join(output, 'assets');
await rm(assets, { recursive: true, force: true });
await mkdir(assets, { recursive: true });
for (const [site, app] of [
  ['teacher', 'teacher-dashboard'],
  // בסביבה עם פורטל המשחקים נפרסים ב־Pages ואינם מוגשים מכאן.
  ...(portal
    ? []
    : [
        ['game', 'wordys-game'],
        ['letters', 'find-letter-game']
      ])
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

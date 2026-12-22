import assert from 'node:assert/strict';
import { join } from 'node:path';
import { readdir, readFile } from 'node:fs/promises';

/** השוואת בתים אחרי פריסה. אין יצירת צימוד או כניסה לחשבון בבדיקה זו. */
const teacher = 'https://test.learn-games.tzlev.ovh';
async function redirect(path: string) {
  const response = await fetch(teacher + path, { redirect: 'manual' });
  assert.equal(response.status, 303);
  const target = new URL(response.headers.get('location')!);
  assert.match(target.origin, /^https:\/\/learn-games-test\.[a-z0-9-]+\.workers\.dev$/);
  return target;
}
const game = await redirect('/wordys');
assert.equal(game.pathname, '/select');
const letters = await redirect('/find-letter');
assert.equal(letters.href, game.origin + '/find-letter/');
const root = join(import.meta.dir, '../.localappdata/cloudflare/assets');
const checks: { file: string; url: string }[] = [];
for (const [site, origin, routes] of [
  ['teacher', teacher, ['/']],
  ['game', game.origin, ['/', '/select', '/settings']],
  ['letters', game.origin + '/find-letter', ['/', '/settings', '/play', '/assessment']]
] as const) {
  const directory = join(root, site);
  for (const route of routes)
    checks.push({ file: join(directory, 'index.html'), url: origin + route });
  for (const path of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (!path.isFile()) continue;
    const file = join(path.parentPath, path.name);
    const suffix = file.slice(directory.length);
    if (suffix === '/index.html') continue;
    checks.push({ file, url: origin + suffix });
  }
}
const failed: string[] = [];
async function check({ file, url }: (typeof checks)[number]) {
  const path = new URL(url).pathname;
  try {
    const res = await fetch(url, {
      redirect: 'error',
      headers: { 'cache-control': 'no-cache' },
      signal: AbortSignal.timeout(20000)
    });
    if (res.status !== 200 || !(await readFile(file)).equals(Buffer.from(await res.arrayBuffer())))
      failed.push(path + ' ' + res.status);
  } catch {
    failed.push(path + ' fetch');
  }
}
for (let offset = 0; offset < checks.length; offset += 6)
  await Promise.all(checks.slice(offset, offset + 6).map(check));
assert.deepEqual(failed, []);
console.log('Verified pilot routes and build assets:', checks.length);

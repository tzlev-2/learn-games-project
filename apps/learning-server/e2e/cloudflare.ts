import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { beginPairing } from './practice';
import { language } from '../../wordys-game/src/lib/services/language';
import { lang } from '../../teacher-dashboard/src/lib/language';

const origin = 'https://test.learn-games.tzlev.ovh';
const browser = await chromium.launch({ executablePath: process.env.LG_CHROMIUM });
try {
  const teacher = await browser.newPage();
  const tablet = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
  const errors: string[] = [];
  tablet.setDefaultTimeout(20000);
  tablet.on('response', (res) => {
    if (res.status() >= 400) console.log('Tablet', res.status(), new URL(res.url()).pathname);
  });
  for (const page of [teacher, tablet]) page.on('pageerror', (err) => errors.push(err.name));
  const health = await teacher.request.get(origin + '/health');
  assert.equal(health.status(), 200);
  assert.equal((await health.json()).ok, true);
  await teacher.goto(origin);
  const gameLink = teacher.getByRole('link', { name: lang.openWordys });
  assert.equal(await gameLink.getAttribute('href'), '/wordys');
  await teacher.getByRole('button', { name: lang.login }).click();
  await teacher.waitForURL('https://accounts.google.com/**', { waitUntil: 'commit' });
  console.log('Teacher home and Google sign-in page reached');

  await tablet.goto(origin + '/wordys', { waitUntil: 'domcontentloaded' });
  const game = new URL(tablet.url());
  assert.equal(game.protocol, 'https:');
  assert.match(game.hostname, /^learn-games-test\.[a-z0-9-]+\.workers\.dev$/);
  await tablet.locator('[data-pairing-gate]').waitFor();
  // בקשת ניסוי אחת. אין אישור צימוד ואין הדפסת קוד.
  console.log('Game ready');
  await beginPairing(tablet, game.origin);
  console.log('Pairing ready');
  await tablet.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await tablet.context().setOffline(true);
  await tablet.goto(game.origin + '/', { waitUntil: 'domcontentloaded' });
  await tablet.getByRole('button', { name: language.startButton }).click();
  await tablet.locator('[data-pairing-gate]').waitFor();
  assert.deepEqual(errors, []);
  console.log('Wordys, temporary pairing request and offline reopening OK');
} finally {
  await browser.close();
}

import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { closePanel, startCode, lessonSettings, playLetters, waitForShell } from './letter-game';
import { checkLayout } from './fixtures';
import { teacherText } from '../../find-letter-game/src/lib/services/language';
import { contentLanguage, language } from '../../wordys-game/src/lib/services/language';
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
  assert.equal(
    await teacher.getByRole('link', { name: lang.openLetters }).getAttribute('href'),
    '/find-letter'
  );
  await checkLayout(teacher, 'pilot-welcome');
  await teacher.getByRole('button', { name: lang.login }).click();
  await teacher.waitForURL('https://accounts.google.com/**', { waitUntil: 'commit' });
  console.log('Teacher home and Google sign-in page reached');

  await lessonSettings(tablet);
  await tablet.goto(origin + '/wordys', { waitUntil: 'domcontentloaded' });
  const game = new URL(tablet.url());
  assert.equal(game.protocol, 'https:');
  assert.match(game.hostname, /^learn-games-test\.[a-z0-9-]+\.workers\.dev$/);
  await tablet.getByRole('heading', { name: contentLanguage.chooseShelf }).waitFor();
  await tablet.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await tablet.goto(origin + '/find-letter');
  await tablet.waitForURL(game.origin + '/find-letter/');
  await waitForShell(tablet);
  // בקשה זמנית אחת. אין אישור צימוד ואין הדפסת קוד.
  await startCode(tablet);
  await tablet.getByRole('button', { name: teacherText.cancel, exact: true }).click();
  await closePanel(tablet);
  await tablet.context().setOffline(true);
  await tablet.reload({ waitUntil: 'domcontentloaded' });
  await waitForShell(tablet);
  await playLetters(tablet);
  console.log('Letter game, temporary pairing request and offline play OK');
  await tablet.goto(game.origin + '/', { waitUntil: 'domcontentloaded' });
  await tablet.getByRole('button', { name: language.startButton }).click();
  await tablet.getByRole('heading', { name: contentLanguage.chooseShelf }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Wordys offline reopening after letter game OK');
} finally {
  await browser.close();
}

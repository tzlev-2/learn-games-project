import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import { type } from 'arktype';
import { defaultShelves } from 'learning-platform/defaults';
import { environments } from '../src/cloudflare/environments';
import { lang, letters, noticeText } from '../../teacher-dashboard/src/lib/language';
import { teacherText as t } from '../../find-letter-game/src/lib/services/language';
import { language as portalText } from '../../main/src/lib/services/language';
import { deviceText } from '../../wordys-game/src/lib/services/language';
import { checkLayout, examples, publicMedia } from './fixtures';
import { deviceSettings, practice, wordSettings } from './practice';
import { approve } from './teacher';
import { closePanel, lessonSettings, playLetters, startCode, waitForShell } from './letter-game';

/** קבלת הייצור לפני פריסה: כתובות הייצור עצמן, מול ההרכבה המקומית בלבד. */
const teacherOrigin = 'https://' + environments.production.teacher;
const gameOrigin = 'https://' + environments.production.portal;
const directory = await mkdtemp(join(tmpdir(), 'lg-portal-'));
const server = Bun.spawn(
  ['node', '--experimental-strip-types', join(import.meta.dir, 'portal-server.ts')],
  {
    stdout: 'pipe',
    stderr: 'ignore'
  }
);
const ready = type('string.json.parse').to({ port: 'number', owner: 'string', viewer: 'string' });
async function boot() {
  const decoder = new TextDecoder();
  let text = '';
  const reader = server.stdout.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    const line = text.split('\n').find((row, i, all) => row.startsWith('{') && i < all.length - 1);
    if (line) return ready.assert(line);
  }
  throw new Error('Local portal did not start');
}

const errors: string[] = [];
async function open(name: string, port: number, assertion?: string) {
  const context = await chromium.launchPersistentContext(join(directory, name), {
    executablePath: process.env.LG_CHROMIUM,
    headless: true,
    ignoreHTTPSErrors: true,
    viewport: assertion ? { width: 1366, height: 768 } : { width: 1024, height: 768 },
    hasTouch: !assertion,
    // מחליף את הכניסה ב־Access. האסימון נשלח רק מפרופיל המורה.
    extraHTTPHeaders: assertion ? { 'cf-access-jwt-assertion': assertion } : undefined,
    args: [
      '--ignore-certificate-errors',
      '--host-resolver-rules=' +
        [teacherOrigin, gameOrigin]
          .map((origin) => `MAP ${new URL(origin).host} 127.0.0.1:${port}`)
          .join(', ') +
        ', MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE static.tzlev.ovh'
    ]
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => errors.push(name + ': ' + error.message));
  page.on('dialog', (dialog) => void dialog.accept());
  return page;
}
const rows = type({ id: 'string' }).array();
function api(page: Page) {
  return (path: string, expected = 200) =>
    page
      .evaluate(async (url) => {
        const reply = await fetch(url);
        return { status: reply.status, body: await reply.json() };
      }, path)
      .then(({ status, body }) => {
        assert.equal(status, expected, path);
        return body.value as unknown;
      });
}

const pages: Page[] = [];
try {
  const { port, owner, viewer } = await boot();
  const teacher = await open('teacher', port, owner);
  pages.push(teacher);
  await teacher.goto(teacherOrigin);
  await teacher.getByLabel(lang.workspaceName, { exact: true }).waitFor();
  assert.equal(await teacher.getByText(lang.pilot, { exact: true }).count(), 0);
  await teacher.getByRole('button', { name: noticeText.open }).click();
  await teacher.getByRole('heading', { name: noticeText.title }).waitFor();
  await checkLayout(teacher, 'privacy-notice');
  await teacher.getByRole('button', { name: lang.close, exact: true }).click();
  await teacher.getByLabel(lang.workspaceName, { exact: true }).fill('Demo');
  await teacher.getByRole('button', { name: lang.create, exact: true }).click();
  await teacher.getByLabel(lang.nickname, { exact: true }).fill('Sample');
  await teacher.getByLabel(lang.group, { exact: true }).fill('Class 1');
  await teacher.getByRole('button', { name: lang.newStudent, exact: true }).click();
  await teacher.getByRole('button', { name: lang.devices, exact: true }).waitFor();
  await checkLayout(teacher, 'teacher-home');
  const ask = api(teacher);
  const [{ id: workspace }] = type({ workspaces: rows }).assert(await ask('/v1/me')).workspaces;
  const root = '/v1/workspaces/' + workspace + '/learners';
  const learner = root + '/' + rows.assert(await ask(root))[0].id;
  console.log('Teacher area, privacy notice and learner OK');

  const tablet = await open('tablet', port);
  pages.push(tablet);
  await lessonSettings(tablet);
  await tablet.goto(teacherOrigin + '/find-letter');
  await tablet.waitForURL(gameOrigin + '/games/find-letter/');
  await waitForShell(tablet);
  await approve(teacher, await startCode(tablet));
  await tablet.getByRole('button', { name: t.claim }).click();
  await tablet.getByText(t.untilRevoked, { exact: true }).waitFor();
  await tablet.getByRole('checkbox', { name: t.track }).check();
  await tablet.getByText(t.active, { exact: false }).first().waitFor();
  await closePanel(tablet);
  console.log('Pairing through the portal OK');

  await tablet.context().setOffline(true);
  await tablet.reload({ waitUntil: 'domcontentloaded' });
  await waitForShell(tablet);
  const played = await playLetters(tablet);
  await tablet
    .locator('[data-pending]')
    .filter({ hasText: String(played.expected.length) })
    .waitFor();
  await tablet.context().setOffline(false);
  const deadline = Date.now() + 20000;
  let sessions = rows.assert(await ask(learner + '/sessions'));
  while (!sessions.length && Date.now() < deadline) {
    await Bun.sleep(300);
    sessions = rows.assert(await ask(learner + '/sessions'));
  }
  assert.equal(sessions.length, 1);
  await teacher.getByRole('button', { name: lang.report, exact: true }).click();
  await teacher.locator('.sheet').getByText(letters.map, { exact: true }).waitFor();
  await checkLayout(teacher, 'portal-report');
  console.log('Offline game, sync and teacher report OK');

  // אותו צימוד זמין ב־Wordys, כי שני המשחקים באותה כתובת. המעקב נשאר כבוי עד לבחירה.
  await publicMedia(tablet.context(), await examples());
  await wordSettings(tablet);
  await tablet.goto(gameOrigin + '/games/wordys/select');
  await tablet.getByRole('heading', { name: deviceText.title + ' Sample' }).waitFor();
  await deviceSettings(tablet);
  await tablet.getByText(deviceText.untilRevoked, { exact: true }).waitFor();
  await tablet.getByText(deviceText.trackingOff, { exact: true }).waitFor();

  // לתלמיד חדש כל האוספים המוכנים כבר מופיעים, בלי הקצאה. המורה מסתיר אחד מהם.
  const [food] = defaultShelves;
  const [sweets, fruits] = food.boxes;
  const control = (name: string) => teacher.getByRole('button', { name, exact: true });
  await tablet.goBack();
  await tablet.getByRole('link', { name: food.name }).click();
  await tablet.locator('[data-default="' + sweets.id + '"]').waitFor();
  assert.equal(await tablet.locator('[data-default]').count(), food.boxes.length);
  await checkLayout(tablet, 'tablet-ready');
  await control(lang.practice).click();
  await control(lang.conceal + ': ' + sweets.name).click();
  await control(lang.reveal + ': ' + sweets.name).waitFor();
  await checkLayout(teacher, 'teacher-ready');
  await deviceSettings(tablet);
  await tablet.getByRole('checkbox', { name: deviceText.tracking }).check();
  await tablet.getByText(deviceText.refresh, { exact: true }).click();
  await tablet.locator('[data-offline-ready=true]').waitFor();
  await tablet.goBack();
  await tablet.locator('[data-default="' + sweets.id + '"]').waitFor({ state: 'detached' });
  await tablet.locator('[data-default="' + fruits.id + '"]').click();
  await practice(
    tablet,
    fruits.cards.map((card) => card.word)
  );
  const reported = Date.now() + 20000;
  while (sessions.length < 2 && Date.now() < reported) {
    await Bun.sleep(300);
    sessions = rows.assert(await ask(learner + '/sessions'));
  }
  assert.equal(sessions.length, 2);
  await control(lang.report).click();
  await control(letters.words).click();
  await teacher.locator('article').filter({ hasText: fruits.name }).waitFor();
  await control(lang.practice).click();
  await control(lang.reveal + ': ' + sweets.name).click();
  await control(lang.conceal + ': ' + sweets.name).waitFor();
  console.log('Ready collections, hiding and report without assignment OK');
  await tablet.goto(gameOrigin + '/');
  assert.ok((await tablet.getByRole('link').count()) >= 6);

  // מכשיר שני מתחבר בקישור בלבד, בלי קוד ובלי חזרה למחשב המורה.
  await teacher.getByRole('button', { name: lang.devices, exact: true }).click();
  await teacher.getByRole('button', { name: lang.makeLink, exact: true }).click();
  const field = teacher.getByLabel(lang.linkLabel, { exact: true });
  const link = await field.inputValue();
  assert.match(link, new RegExp('^' + teacherOrigin + '/pair#[0-9a-f]{64}$'));
  await teacher.getByRole('img', { name: lang.qr }).waitFor();
  await checkLayout(teacher, 'device-link');
  const second = await open('second', port);
  pages.push(second);
  await second.goto(link);
  await second.getByRole('heading', { name: portalText.pair.ask + ' Sample?' }).waitFor();
  assert.equal(new URL(second.url()).origin, gameOrigin);
  await checkLayout(second, 'pair-confirm');
  // רענון לפני הלחיצה אינו מנצל את הקישור.
  await second.reload();
  await second.getByRole('button', { name: portalText.pair.confirm, exact: true }).click();
  await second.getByRole('heading', { name: portalText.pair.connected + ' Sample' }).waitFor();
  assert.equal(second.url(), gameOrigin + '/pair');
  await checkLayout(second, 'pair-done');
  await teacher.getByText(lang.linkUsed, { exact: true }).waitFor();
  assert.equal(await field.count(), 0);
  await second.getByRole('link', { name: portalText.pair.wordys }).click();
  await second.getByRole('heading', { name: deviceText.title + ' Sample' }).waitFor();
  // מכשיר מחובר אינו מוחלף בשקט. קודם ניתוק מפורש, ואז אותו אישור.
  await teacher.getByRole('button', { name: lang.makeLink, exact: true }).click();
  await second.goto(await field.inputValue());
  await second.getByRole('heading', { name: portalText.pair.already + ' Sample' }).waitFor();
  await second.getByRole('button', { name: portalText.pair.replace, exact: true }).click();
  await second.getByRole('button', { name: portalText.pair.confirm, exact: true }).click();
  await second.getByRole('heading', { name: portalText.pair.connected + ' Sample' }).waitFor();
  const late = await open('late', port);
  pages.push(late);
  await late.goto(link);
  await late.getByText(portalText.pair.expired, { exact: true }).waitFor();
  await late.goto(gameOrigin + '/pair');
  await late.getByText(portalText.pair.missing, { exact: true }).waitFor();
  console.log('Device link, single use and missing link OK');

  const stranger = await open('stranger', port, viewer);
  pages.push(stranger);
  await stranger.goto(teacherOrigin);
  await stranger.getByLabel(lang.workspaceName, { exact: true }).waitFor();
  await api(stranger)(root, 403);
  await api(stranger)(learner + '/sessions', 403);
  await api(stranger)(learner + '/sessions/' + sessions[0].id + '/summary', 403);
  assert.deepEqual(errors, []);
  console.log('Shared pairing, portal home and account separation OK');
} finally {
  await Promise.allSettled(pages.map((page) => page.context().close()));
  server.kill();
  await server.exited;
  await rm(directory, { recursive: true, force: true });
}

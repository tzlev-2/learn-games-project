import { Database } from 'bun:sqlite';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { lang as t, letters, messages } from '../../teacher-dashboard/src/lib/language';
import { browserEndpoint } from '../src/browser';
import { teacherSite } from '../src/local-sites';
import { attempt, letterFixture } from '../test/letter-fixture';
import { checkLayout } from './fixtures';

// כל הבקשות נענות בתוך התהליך על ידי בניית המורה ונתיבי המוצר מול SQLite בזיכרון.
const origin = 'http://127.0.0.1:39102';
const browser = await chromium.launch({
  executablePath: process.env.LG_CHROMIUM
});
const db = new Database(':memory:');
try {
  const { app, api, first, send, grant } = await letterFixture(db);
  const revokeSummary = await grant('summary');
  const events = first + '/sessions/letters/events';
  const requests: string[] = [];
  const errors: string[] = [];
  const site = browserEndpoint('teacher', origin, {
    api: (req) => app.fetch(req),
    auth: () => new Response(null, { status: 403 }),
    frontend: teacherSite()
  });
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    serviceWorkers: 'block'
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror', (error) => errors.push(error.name));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    assert.equal(url.origin, origin);
    assert.equal(request.method(), 'GET');
    const path = url.pathname;
    requests.push(path);
    const res = await site(new Request(url, { headers: api.cookie(api.guest) }));
    const body = Buffer.from(await res.arrayBuffer());
    if (path.endsWith('/summary')) {
      assert.doesNotMatch(body.toString(), /"board"|"question"|"selected"|word\.edit|selection-/);
    }
    return route.fulfill({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body
    });
  });
  const sheet = page.locator('.sheet');
  const game = (name: string) => sheet.getByRole('button', { name, exact: true });
  const refresh = sheet.getByRole('button', { name: t.refresh, exact: true });
  await page.goto(origin);
  await sheet.getByText(t.summaryOnly, { exact: true }).waitFor();
  await sheet.getByText(letters.map, { exact: true }).waitFor();
  const cell = sheet.getByRole('table').getByRole('button');
  assert.match(await cell.innerText(), /1\/2/);
  await cell.tap();
  await page.getByRole('dialog').getByText(letters.contrasts.both).waitFor();
  await page.keyboard.press('Escape');
  await game(letters.words).click();
  await sheet.getByText(t.measures.completed, { exact: true }).first().waitFor();
  await game(letters.game).click();
  assert.ok(requests.includes(first + '/sessions/letters/summary'));
  assert.ok(requests.includes(first + '/sessions/words/summary'));
  assert.ok(!requests.some((url) => url.endsWith('/events')));
  await checkLayout(page, 'report-tablet');

  await send('letters', [attempt(4, 'later', 1, 'b__hirik')]);
  const refreshed = page.waitForResponse(origin + first + '/sessions/letters/summary');
  await refresh.click();
  assert.equal((await refreshed).status(), 200);
  await sheet.getByText(letters.times(2), { exact: true }).waitFor();
  assert.match(await cell.innerText(), /1\/3/);
  assert.ok(!requests.some((url) => url.endsWith('/events')));

  const revokeEvents = await grant('events');
  await page.reload();
  await page.setViewportSize({ width: 1366, height: 768 });
  const detail = page.waitForResponse(origin + events);
  await sheet.getByRole('button', { name: t.details, exact: true }).first().click();
  assert.equal((await detail).status(), 200);
  await sheet.getByText(letters.correctedChoice, { exact: true }).waitFor();
  assert.equal(await sheet.locator('.tiles').count(), 4);
  assert.deepEqual(await sheet.locator('.picked bdi').allTextContents(), [
    'בִּ',
    'בַּ',
    'בַּ',
    'בִּ'
  ]);
  await checkLayout(page, 'report-desktop');
  assert.equal(await sheet.getByText(t.typing, { exact: true }).count(), 0);
  await game(letters.words).click();
  await game(t.details).click();
  await sheet.getByText(t.hidden, { exact: true }).waitFor();
  await game(letters.game).click();

  await revokeEvents();
  await revokeSummary();
  await refresh.click();
  await sheet.getByText(messages.denied, { exact: true }).waitFor();
  assert.equal(await sheet.locator('article').count(), 0);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('Letter and Wordys reports, refresh, event access and revocation OK');
} finally {
  await browser.close();
  db.close();
}

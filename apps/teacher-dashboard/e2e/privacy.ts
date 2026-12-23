import assert from 'node:assert/strict';
import type { Browser, Route } from 'playwright';
import { lang as t, messages, privacyText as p } from '../src/lib/language';
import type { LearnerExport } from 'learning-platform/privacy';

/** בודקים את האתר הבנוי עם שני תלמידים בעלי אותו כינוי ובלי חיבור לשרת חיצוני. */
export async function checkPrivacy(browser: Browser) {
  const origin = 'http://127.0.0.1:39102';
  const workspaceId = 'private';
  const workspace = { id: workspaceId, name: 'קְבוּצָה', kind: 'personal', owner: true };
  const nickname = 'שַׁחַר';
  const root = '/v1/workspaces/' + workspaceId;
  let before = 1750000012345;
  let students = ['first', 'second'];
  let retentionDays: number | null = null;
  let eligible = 1;
  let active = 'first';
  let pending: string[] = [];
  let wrongScope = true;
  let staleExport: Route | undefined;
  let hold = true;
  let malformed = true;
  let conflict = true;
  let downloads = 0;
  let cleanups = 0;
  let inquiries = 0;
  const erasures: string[] = [];
  const errors: string[] = [];
  const file: LearnerExport = {
    schemaVersion: 1,
    nickname,
    retentionDays: null,
    exportedAt: before,
    assignments: [],
    sessions: [
      {
        id: 's',
        gameId: 'find-letter-game',
        skillId: 'letter-recognition',
        receivedAt: 50,
        events: [
          {
            id: 'e',
            sequence: 1,
            at: 45,
            type: 'question.attempt',
            data: {
              question: 'q',
              target: 'b',
              selected: 'b',
              correct: true,
              attempt: 1,
              elapsedMs: 42
            }
          }
        ]
      }
    ]
  };
  async function intercept(route: Route) {
    const request = route.request();
    const { pathname: path, origin: site } = new URL(request.url());
    assert.equal(site, origin);
    if (path === '/' || path === '/mark.svg' || path.startsWith('/_app/'))
      return route.fulfill({ path: 'build' + (path === '/' ? '/index.html' : path) });
    const respond = (value: unknown) => route.fulfill({ json: { ok: true, value } });
    const method = request.method();
    if (path === '/v1/me')
      return respond({ subject: 'teacher', email: 'test@example.test', workspaces: [workspace] });
    if (path === root + '/learners')
      return respond(
        students.map((id) => ({
          id,
          nickname,
          group: null,
          permissions: ['learning.summary.read']
        }))
      );
    if (path.endsWith('/sessions')) return respond([]);
    if (path === root + '/pending-erasures') {
      assert.equal(method, 'GET');
      inquiries++;
      return respond(pending);
    }
    const prefix = root + '/learners/' + active + '/privacy';
    const scope = { workspaceId, learnerId: active };
    if (path === prefix && method === 'GET')
      return respond({
        ...scope,
        nickname,
        learnerId: wrongScope ? 'second' : active,
        sessions: eligible,
        events: eligible,
        assignments: 0,
        versions: 0,
        devices: 3,
        invitations: 4,
        retentionDays,
        eligible: retentionDays === null ? 0 : eligible,
        before: retentionDays === null ? null : before
      });
    if (path === prefix + '/export' && method === 'GET') {
      if (hold) {
        staleExport = route;
        hold = false;
        return;
      }
      if (malformed) {
        malformed = false;
        return respond({ ...file, token: 'unexpected' });
      }
      return respond(file);
    }
    if (path === prefix + '/retention' && method === 'PUT') {
      retentionDays = retentionDays === null ? 17 : null;
      assert.deepEqual(request.postDataJSON(), { ...scope, retentionDays });
      return respond(true);
    }
    if (path === prefix + '/cleanup' && method === 'POST') {
      assert.deepEqual(request.postDataJSON(), {
        ...scope,
        retentionDays: 17,
        before,
        confirm: 'cleanup'
      });
      if (conflict) {
        conflict = false;
        before += 1000;
        return route.fulfill({ status: 409 });
      }
      cleanups++;
      eligible = 0;
      return respond({ removed: 1 });
    }
    if (path === prefix + '/erase' && method === 'POST') {
      assert.deepEqual(request.postDataJSON(), { ...scope, confirm: 'erase' });
      erasures.push(active);
      students = students.filter((id) => id !== active);
      if (active === 'first' && !pending.length) {
        pending = [active];
        return route.fulfill({ status: 503 });
      }
      pending = [];
      return respond(true);
    }
    assert.fail('Unexpected request ' + method + ' ' + path);
  }

  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  page.setDefaultTimeout(7500);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('download', () => downloads++);
  await page.route('**/*', (route) =>
    intercept(route).catch((error) => {
      errors.push(String(error));
      return route.abort();
    })
  );
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const shown = (text: string) => page.getByText(text, { exact: true }).first().waitFor();
  const field = (name: string) => page.getByLabel(name, { exact: true });
  const checkWidth = async () =>
    assert(
      await page.evaluate(
        () =>
          document.documentElement.dir === 'rtl' &&
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('dialog[open]')].every(
            (d) => d.scrollWidth <= d.clientWidth
          )
      )
    );
  await page.goto(origin);
  await button(nickname + ' · second').waitFor();
  await button(t.data).click();
  await shown(messages.invalidResponse);
  assert.equal(await button(p.erase).count(), 0);
  wrongScope = false;
  await page.locator('.sheet').getByRole('button', { name: t.refresh }).click();
  await button(p.export).click();
  await button(nickname + ' · second').click();
  active = 'second';
  await button(t.data).click();
  await button(p.export).waitFor();
  assert(staleExport);
  await staleExport.fulfill({ json: { ok: true, value: file } });
  await checkWidth();
  await button(p.export).click();
  await shown(messages.invalidResponse);
  assert.equal(downloads, 0);
  const download = page.waitForEvent('download');
  await button(p.export).click();
  const result = await download;
  assert.equal(result.suggestedFilename(), 'learner-v1-' + before + '.json');
  assert.deepEqual(await Bun.file(await result.path()).json(), file);
  await result.delete();
  await page.setViewportSize({ width: 360, height: 800 });
  assert.deepEqual(await field(t.student).locator('option').allTextContents(), [
    nickname + ' · first',
    nickname + ' · second'
  ]);
  await checkWidth();
  assert.equal(await button(p.cleanup).count(), 0);
  await field(p.policy).selectOption({ label: p.limited });
  assert(await button(p.save).isDisabled());
  await field(p.days).fill('0');
  await shown(p.invalidDays);
  assert(await button(p.save).isDisabled());
  await field(p.days).fill('17');
  await button(p.save).click();
  await button(p.cleanup).waitFor();
  await field(p.days).fill('2');
  assert.equal(await button(p.cleanup).count(), 0);
  await field(p.days).fill('17');
  await button(p.cleanup).click();
  await button(p.confirmCleanup).waitFor();
  await checkWidth();
  await page.keyboard.press('Escape');
  await button(p.confirmCleanup).waitFor({ state: 'hidden' });
  assert.equal(cleanups, 0);
  await button(p.cleanup).click();
  await button(p.confirmCleanup).click();
  await shown(messages.conflict);
  assert.equal(cleanups, 0);
  await button(p.cleanup).click();
  await page.getByRole('dialog').getByText(p.cutoffTime(before), { exact: true }).waitFor();
  await button(p.confirmCleanup).click();
  await shown(p.cleaned(1));
  assert(await button(p.cleanup).isDisabled());
  await field(p.policy).selectOption({ label: p.manual });
  await button(p.save).click();
  await shown(p.saved);
  assert.equal(retentionDays, null);
  await button(p.erase).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByText('second', { exact: true }).waitFor();
  await dialog.getByText(p.eraseEffect).waitFor();
  await checkWidth();
  assert(await button(t.cancel).evaluate((el) => document.activeElement === el));
  await button(t.cancel).click();
  assert.deepEqual(erasures, []);
  // החלפה יזומה בזמן חלונית האישור חייבת לפרק את האישור של הכרטיס הקודם.
  await button(p.erase).click();
  await page.locator('select.mobile').evaluate((select: HTMLSelectElement) => {
    select.value = 'first';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await dialog.waitFor({ state: 'hidden' });
  assert.deepEqual(erasures, []);
  await field(t.student).selectOption('second');
  await button(t.data).click();
  await button(p.erase).click();
  await button(p.confirmErase).click();
  await shown(p.erased);
  assert.deepEqual(erasures, ['second']);
  active = 'first';
  await button(t.data).click();
  await button(p.erase).click();
  await button(p.confirmErase).click();
  await shown(p.uncertain);
  await page.getByRole('alert').getByText('first', { exact: true }).waitFor();
  await shown(t.empty);
  await page.reload();
  await shown(t.empty);
  assert.equal(inquiries, 0);
  await button(p.pending).click();
  await button(p.resume + ' first').click();
  await button(p.confirmResume).waitFor();
  assert.equal(await page.getByText(nickname, { exact: false }).count(), 0);
  await checkWidth();
  await button(p.confirmResume).click();
  await shown(p.none);
  assert.equal(downloads, 1);
  assert.equal(cleanups, 1);
  assert.deepEqual(erasures, ['second', 'first', 'first']);
  assert.equal(inquiries, 1);
  assert.deepEqual(errors, []);
  console.log('Dashboard privacy flow passed');
}

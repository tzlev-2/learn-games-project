import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { type } from 'arktype';
import { observation, validLetterAttempt, learningEvents } from 'learning-platform';
import { readLearnerExport } from 'learning-platform/privacy';
import { serveLocal } from '../src/local-runtime';
import { connectLocalProduct } from '../src/local-product';
import { createTestAuth } from '../test/auth/provider';
import { checkLayout, lostReceipt, profile } from './fixtures';
import { teacherApi } from './access';
import { deviceSettings } from './practice';
import { login, approve } from './teacher';
import { closePanel, lessonSettings, letterPanel, playLetters, startCode, waitForShell } from './letter-game';
import { lang, letters, privacyText } from '../../teacher-dashboard/src/lib/language';
import { language, teacherText as t } from '../../find-letter-game/src/lib/services/language';
import { contentLanguage, deviceText } from '../../wordys-game/src/lib/services/language';

const rows = type({ id: 'string' }).array();
const choice = (page: Page) => page.getByRole('checkbox', { name: t.track });
const home = '/find-letter/';

async function learner(page: Page) {
  await page.getByLabel(lang.workspaceName, { exact: true }).fill('Demo');
  await page.getByRole('button', { name: lang.create, exact: true }).click();
  await page.getByLabel(lang.nickname, { exact: true }).fill('Sample');
  await page.getByRole('button', { name: lang.newStudent, exact: true }).click();
  await page.getByRole('button', { name: lang.devices, exact: true }).waitFor();
  const api = teacherApi(page);
  const workspace = type({ workspaces: rows }).assert(await api('/v1/me')).workspaces[0];
  const root = '/v1/workspaces/' + workspace.id + '/learners';
  const [{ id }] = rows.assert(await api(root));
  const other = type({ id: 'string' }).assert(await api(root, 'POST', { nickname: 'Other' }));
  return { path: root + '/' + id, second: root + '/' + other.id };
}

async function pair(tablet: Page, owner: Page) {
  const code = await startCode(tablet);
  await approve(owner, code);
  await tablet.getByRole('button', { name: t.claim }).click();
  await tablet.getByText(t.untilRevoked, { exact: true }).waitFor();
  assert.equal(await choice(tablet).isChecked(), false);
  await choice(tablet).check();
  await tablet.getByText(t.active, { exact: false }).first().waitFor();
  await closePanel(tablet);
}

async function reports(page: Page, path: string, played: Awaited<ReturnType<typeof playLetters>>) {
  const api = teacherApi(page);
  const sessions = rows.assert(await api(path + '/sessions'));
  assert.equal(sessions.length, 1);
  const { id } = sessions[0];
  const route = path + '/sessions/' + id;
  const summary = type({
    count: 'number',
    gameId: 'string',
    letters: {
      groups: type({
        questions: 'number',
        firstCorrect: 'number',
        errors: 'number',
        corrected: 'number',
        contrast: 'string',
        size: 'number'
      }).array(),
      confusions: type({ target: 'string', choice: 'string', count: 'number' }).array()
    }
  }).assert(await api(route + '/summary'));
  const { groups, confusions } = summary.letters;
  assert.ok(groups.every((g) => g.contrast === 'both' && g.size === 4));
  for (const key of ['questions', 'firstCorrect', 'errors', 'corrected'] as const) {
    assert.equal(
      groups.reduce((sum, group) => sum + group[key], 0),
      key === 'questions' ? 4 : 2
    );
  }
  assert.deepEqual(
    confusions.map((c) => [c.target, c.choice, c.count]).sort(),
    [
      ['b__none', 'ba', 1],
      ['ba', 'b__none', 1]
    ].sort()
  );
  assert.equal(summary.count, played.expected.length);
  assert.equal(summary.gameId, 'find-letter-game');
  assert.equal('content' in summary, false);
  assert.equal('events' in summary, false);
  const detail = type({ events: observation.array() }).assert(await api(route + '/events'));
  assert.deepEqual(
    detail.events.map((row) => row.sequence),
    [1, 2, 3, 4, 5, 6]
  );
  assert.equal(new Set(detail.events.map((row) => row.id)).size, 6);
  assert.ok(learningEvents(id, detail.events).every(validLetterAttempt));
  const questions = new Set();
  for (const [i, { data }] of detail.events.entries()) {
    const { target, selected, correct, attempt } = data;
    assert.deepEqual({ target, selected, correct, attempt }, played.expected[i]);
    assert.equal(data.board, JSON.stringify(played.board));
    assert.equal(data.voice, true);
    assert.equal(data.grid, '2x3');
    assert.equal(data.boardVersion, 1);
    questions.add(data.question);
    if (attempt === 2) {
      assert.equal(data.question, detail.events[i - 1].data.question);
      assert.ok(Number(data.elapsedMs) >= Number(detail.events[i - 1].data.elapsedMs) + 450);
    }
  }
  assert.equal(questions.size, 4);
  await page.getByRole('button', { name: lang.report, exact: true }).click();
  const sheet = page.locator('.sheet');
  await sheet.getByText(letters.map, { exact: true }).waitFor();
  await sheet.locator('.stats .large').getByText(letters.ratio(2, 4), { exact: true }).waitFor();
  await sheet.getByRole('button', { name: lang.details, exact: true }).first().click();
  await sheet.locator('.tiles').nth(5).waitFor();
  const tiles = sheet.locator('.tiles');
  assert.equal(await tiles.count(), played.expected.length);
  for (const [i, step] of played.expected.entries()) {
    assert.deepEqual(await tiles.nth(i).locator('bdi').allTextContents(), played.labels);
    assert.equal(
      await tiles.nth(i).locator('.picked bdi').textContent(),
      played.labels[played.board.indexOf(step.selected)]
    );
  }
  await checkLayout(page, 'letter-report');
  await page.setViewportSize({ width: 360, height: 800 });
  await checkLayout(page, 'letter-report-narrow');
  await page.setViewportSize({ width: 1366, height: 768 });
  return { route, summary };
}

async function permissions(
  owner: Page,
  guest: Page,
  path: string,
  meeting: Awaited<ReturnType<typeof reports>>
) {
  const api = teacherApi(owner);
  const viewer = teacherApi(guest);
  const { email } = type({ email: 'string' }).assert(await viewer('/v1/me'));
  const detail = meeting.route + '/events';
  await viewer(meeting.route + '/summary', 'GET', undefined, 403);
  for (const role of ['summary', 'events']) {
    const offer = type({ token: 'string', id: 'string' }).assert(
      await api(path + '/invitations', 'POST', { email, role, expiresAt: Date.now() + 3600000 })
    );
    await viewer('/v1/invitations/accept', 'POST', { token: offer.token });
    await viewer(path + '/privacy/export', 'GET', undefined, 403);
    assert.deepEqual(await viewer(meeting.route + '/summary'), meeting.summary);
    if (role === 'summary') await viewer(detail, 'GET', undefined, 403);
    else assert.deepEqual(await viewer(detail), await api(detail));
    await api(path + '/invitations/' + offer.id, 'DELETE');
    await viewer(meeting.route + '/summary', 'GET', undefined, 403);
  }
}

async function cleared(page: Page) {
  const counts = await page.evaluate(
    () =>
      new Promise<number[]>((resolve, reject) => {
        const request = indexedDB.open('learn-games-device');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const names = Array.from(db.objectStoreNames);
          const tx = db.transaction(names, 'readonly');
          const reads = names.map((name) => tx.objectStore(name).count());
          tx.oncomplete = () => {
            db.close();
            resolve(reads.map((r) => r.result));
          };
          tx.onabort = () => reject(tx.error);
        };
      })
  );
  assert.ok(counts.length >= 4 && counts.every((n) => n === 0));
  assert.ok(await page.evaluate(() => localStorage.getItem('learn-booster-profiles:v1') !== null));
}

const directory = await mkdtemp(join(tmpdir(), 'lg-letters-'));
const fault = lostReceipt();
try {
  const site = await serveLocal({
    teacherPort: 0,
    gamePort: 0,
    async connect(origin, close) {
      const auth = await createTestAuth({
        origin,
        storage: { kind: 'sqlite', file: join(directory, 'teacher.test.sqlite') }
      });
      const services = await connectLocalProduct(
        {
          LG_SQLITE_FILE: join(directory, 'learning.sqlite'),
          LG_IDENTITY_SQLITE_FILE: join(directory, 'identity.sqlite'),
          LG_MEDIA_DIR: join(directory, 'media'),
          LG_DEVICE_LIFETIME_MS: 'until-revoked'
        },
        close,
        auth
      );
      return { ...services, api: fault.wrap(services.api) };
    }
  });
  let tablet: Awaited<ReturnType<typeof profile>> | undefined;
  let desktop: typeof tablet;
  let guest: typeof tablet;
  const { teacherOrigin, gameOrigin } = site;
  try {
    desktop = await profile(directory, 'teacher');
    const owner = desktop.page;
    await login(owner, teacherOrigin, 'owner');
    const { path, second } = await learner(owner);
    const api = teacherApi(owner);
    assert.deepEqual(await api(path + '/content'), []);
    const link = owner.getByRole('link', { name: lang.openLetters });
    assert.equal(await link.getAttribute('href'), '/find-letter');
    assert.equal(
      await owner.getByRole('link', { name: lang.openWordys }).getAttribute('href'),
      '/wordys'
    );
    tablet = await profile(directory, 'tablet');
    await lessonSettings(tablet.page);
    await tablet.page.goto(teacherOrigin + '/find-letter');
    await tablet.page.waitForURL(gameOrigin + home);
    await waitForShell(tablet.page);
    await pair(tablet.page, owner);
    console.log('Teacher, two learners, no assignment, pairing and consent OK');
    await tablet.page.goto(gameOrigin + '/select');
    await tablet.page.getByRole('heading', { name: deviceText.title + ' Sample' }).waitFor();
    await deviceSettings(tablet.page);
    await tablet.page.getByText(deviceText.untilRevoked, { exact: true }).waitFor();
    await tablet.page.getByText(deviceText.trackingOff, { exact: true }).waitFor();
    await tablet.page.goto(gameOrigin + home);
    await waitForShell(tablet.page);
    await letterPanel(tablet.page);
    assert.equal(await choice(tablet.page).isChecked(), true);
    await tablet.page.setViewportSize({ width: 360, height: 800 });
    await checkLayout(tablet.page, 'pair-narrow');
    await closePanel(tablet.page);
    await tablet.context.close();
    assert.deepEqual(tablet.errors, []);

    tablet = await profile(directory, 'tablet', true);
    await tablet.page.goto(gameOrigin + home);
    await waitForShell(tablet.page);
    const played = await playLetters(tablet.page);
    await tablet.page.locator('[data-pending]').filter({ hasText: '6' }).waitFor();
    await tablet.context.close();
    assert.deepEqual(tablet.errors, []);
    assert.deepEqual(await api(path + '/sessions'), []);
    console.log('Cold offline game, four questions, two corrections and persisted queue OK');

    tablet = await profile(directory, 'tablet', true);
    await tablet.page.goto(gameOrigin + home);
    await letterPanel(tablet.page);
    await tablet.page.locator('[data-pending]').filter({ hasText: '6' }).waitFor();
    fault.arm();
    await tablet.context.setOffline(false);
    await fault.lost();
    await tablet.page.locator('[data-delivery=offline]').waitFor();
    fault.release();
    await tablet.page.getByRole('button', { name: t.refresh }).click();
    await tablet.page.getByText(t.saved, { exact: false }).waitFor();
    assert.equal(fault.stats().accepted, 6);
    assert.ok(fault.stats().duplicates >= fault.stats().dropped);
    assert.deepEqual(await api(second + '/sessions'), []);
    const meeting = await reports(owner, path, played);
    guest = await profile(join(directory, 'guest'), 'teacher');
    await login(guest.page, teacherOrigin, 'viewer');
    await permissions(owner, guest.page, path, meeting);
    console.log('Replay, board, attempts, timing and report permissions OK', fault.stats());

    await tablet.context.setOffline(true);
    await closePanel(tablet.page);
    await tablet.page.getByRole('button', { name: language.startButtonLabel }).click();
    await tablet.page.locator('.letter-card').first().click();
    await tablet.page.locator('[data-pending]').waitFor();
    const [device] = rows.assert(await api(path + '/devices'));
    await api(path + '/devices/' + device.id, 'DELETE');
    await tablet.context.setOffline(false);
    await tablet.page.getByText(t.error.revoked, { exact: true }).waitFor();
    await cleared(tablet.page);
    assert.equal(fault.stats().accepted, 6);
    assert.deepEqual(rows.assert(await api(path + '/sessions')).length, 1);
    assert.deepEqual([...desktop.errors, ...guest.errors, ...tablet.errors], []);
    console.log('Offline revocation, local cleanup and no late delivery OK');

    // צימוד חדש באותו מקור מחייב אישור מעקב חדש, גם אחרי הפעלה באותו פרופיל.
    await tablet.page.goto(gameOrigin + home);
    await pair(tablet.page, owner);
    const overview = type({
      workspaceId: 'string',
      learnerId: 'string',
      retentionDays: 'null',
      events: '6'
    }).assert(await api(path + '/privacy'));
    await api(path + '/privacy/retention', 'PUT', {
      workspaceId: overview.workspaceId,
      learnerId: overview.learnerId,
      retentionDays: 14
    });
    const data = readLearnerExport(await api(path + '/privacy/export'));
    assert.ok(data.ok && data.value.retentionDays === 14);
    assert.equal(data.value.sessions.length, 1);
    assert.deepEqual(
      data.value.sessions[0].events,
      type({ events: observation.array() }).assert(await api(meeting.route + '/events')).events
    );
    await tablet.context.setOffline(true);
    await tablet.page.getByRole('button', { name: language.startButtonLabel }).click();
    await tablet.page.locator('.letter-card').first().click();
    await tablet.page.locator('[data-pending]').waitFor();
    const button = (name: string) => owner.getByRole('button', { name, exact: true });
    await button(lang.data).click();
    await button(privacyText.erase).click();
    await button(privacyText.confirmErase).click();
    await owner.getByText('Other', { exact: true }).first().waitFor();
    const remaining = rows.assert(await api(path.slice(0, path.lastIndexOf('/'))));
    assert.deepEqual(
      remaining.map((row) => row.id),
      [second.split('/').at(-1)!]
    );
    await api(meeting.route + '/summary', 'GET', undefined, 403);
    await tablet.context.setOffline(false);
    await tablet.page.getByText(t.error.revoked, { exact: true }).waitFor();
    await cleared(tablet.page);
    await tablet.page.goto(gameOrigin + '/select');
    await tablet.page.getByRole('heading', { name: contentLanguage.chooseShelf }).waitFor();
    assert.equal(await tablet.page.locator('[data-assignment]').count(), 0);
    assert.equal(fault.stats().accepted, 6);
    assert.deepEqual(await api(second + '/sessions'), []);
    assert.deepEqual([...desktop.errors, ...guest.errors, ...tablet.errors], []);
    console.log('Re-pairing, retention, export, erasure and offline queue purge OK');
  } finally {
    await Promise.allSettled([desktop, tablet, guest].map((p) => p?.context.close()));
    await site.shutdown();
  }
} finally {
  await rm(directory, { force: true, recursive: true });
}

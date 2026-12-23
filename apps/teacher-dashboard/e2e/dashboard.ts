import { testLetterReports } from './letters';
import assert from 'node:assert/strict';
import { chromium, type Route } from 'playwright';
import { assign, draft, personalize, publish, type Edition } from 'learning-platform';
import { defaultCollections, defaultShelves } from 'learning-platform/defaults';
import { lang as t, privacyText } from '../src/lib/language';
import type { Device, Invitation, Learner, Workspace } from '../src/lib/contracts';
import { checkPrivacy } from './privacy';

// כל הרשת מבודדת בדפדפן הבדיקה, לרבות תהליך ההפניה והקבצים הסטטיים.
const origin = 'http://127.0.0.1:39101';
const w = '/v1/workspaces/example';
const l = w + '/learners/sample';
const secondary = '/v1/workspaces/other/learners/shared';
const workspaces: Workspace[] = [];
const students: Learner[] = [];
let devices: Device[] = [];
let invites: Invitation[] = [];
let authenticated = false;
let collectionId = '';
let assigned: Edition | undefined;
let conflict = false;
let hidden: string[] = [];
let refuseHiding = false;
const versions: Edition[] = [];
const visits: string[] = [];
const media: string[] = [];
const errors: string[] = [];
const pixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

// קובץ WAV קצר של שקט לבדיקת ניגון ללא הקלטה אישית.
const recording = Buffer.concat([
  Buffer.from(
    '524946466403000057415645666d74201000000001000100401f0000401f0000010008006461746120030000',
    'hex'
  ),
  Buffer.alloc(800, 128)
]);
async function intercept(route: Route) {
  const request = route.request();
  const url = new URL(request.url());
  // התמונות וההקלטות של האוספים המוכנים ציבוריות, ומגיעות ממקור המשחק.
  if (url.origin === 'https://static.tzlev.ovh') {
    assert.equal(request.headers()['cookie'], undefined);
    const picture = url.pathname.endsWith('.png');
    media.push(url.pathname.split('/').at(-1)!);
    return route.fulfill({
      body: picture ? pixel : recording,
      contentType: picture ? 'image/png' : 'audio/wav'
    });
  }
  assert.equal(url.origin, origin);
  const path = url.pathname;
  const method = request.method();
  const respond = (value: unknown) => route.fulfill({ json: { ok: true, value } });
  if (path === '/' || path.startsWith('/_app/') || path === '/mark.svg')
    return route.fulfill({ path: 'build' + (path === '/' ? '/index.html' : path) });
  visits.push(method + ' ' + path);
  if (path === '/api/auth/sign-in/social') {
    assert.equal(method, 'POST');
    assert.deepEqual(request.postDataJSON(), { provider: 'google', callbackURL: origin + '/' });
    authenticated = true;
    return route.fulfill({ json: { url: origin + '/', redirect: true } });
  }
  if (path === '/api/auth/sign-out') {
    assert.deepEqual(request.postDataJSON(), {});
    authenticated = false;
    return route.fulfill({ json: { success: true } });
  }
  if (!authenticated)
    return route.fulfill({ status: 401, json: { ok: false, reason: 'unauthorized' } });
  if (path === '/v1/me')
    return respond({ subject: 'teacher', email: 'owner@example.test', workspaces });
  if (path === '/v1/workspaces') {
    const { name, kind } = request.postDataJSON();
    workspaces.push({ id: 'example', name, kind, owner: true });
    return respond(workspaces[0]);
  }
  if (path === w + '/learners') {
    if (method === 'GET') return respond(students);
    students.push({
      id: 'sample',
      nickname: request.postDataJSON().nickname,
      group: request.postDataJSON().group,
      permissions: [
        'content.read',
        'content.publish',
        'learning.summary.read',
        'learning.events.read',
        'learning.typing.read'
      ]
    });
    return respond(students[0]);
  }
  if (path === w + '/media') {
    if (request.headers()['content-type'] === 'audio/wav') {
      assert.deepEqual(request.postDataBuffer(), recording);
      return respond({ provider: 'private', key: 'audio', version: 'a' });
    }
    assert.equal(request.headers()['content-type'], 'image/png');
    assert.deepEqual(request.postDataBuffer(), pixel);
    return respond({ provider: 'private', key: 'picture', version: 'a' });
  }
  if (path === w + '/media/audio/a')
    return route.fulfill({ body: recording, contentType: 'audio/wav' });
  if (path === w + '/media/picture/a')
    return route.fulfill({ body: pixel, contentType: 'image/png' });
  if (path === w + '/content')
    return respond(versions.length ? [{ id: collectionId, revision: versions.length }] : []);
  if (path === l + '/visibility') {
    if (method === 'GET') return respond(hidden);
    assert.equal(method, 'PUT');
    const body = request.postDataJSON();
    if (refuseHiding)
      return route.fulfill({ status: 409, json: { ok: false, reason: 'conflict' } });
    hidden = hidden.filter((id) => !body.ids.includes(id));
    if (body.hidden) hidden.push(...body.ids);
    return respond(hidden);
  }
  if (path === l + '/content')
    return respond(assigned ? [{ id: collectionId, revision: assigned.revision }] : []);
  if (path.startsWith(w + '/content/')) {
    if (method === 'GET') {
      assert.equal(path, w + '/content/' + collectionId);
      return respond(versions[Number(url.searchParams.get('revision') ?? versions.length) - 1]);
    }
    const body: unknown = request.postDataJSON();
    assert(publish.allows(body));
    assert.equal(body.expectedRevision, versions.length);
    collectionId = path.split('/').at(-1)!;
    const value = draft(body);
    assert(value.ok);
    if (conflict) {
      versions.push({
        ...versions.at(-1)!,
        title: 'other revision',
        revision: versions.length + 1
      });
      return route.fulfill({ status: 409, json: { ok: false, reason: 'conflict' } });
    }
    versions.push({ ...value.value, revision: versions.length + 1 });
    return respond({ id: collectionId, revision: versions.length });
  }
  if (path === l + '/content/' + collectionId + '/assign') {
    const body: unknown = request.postDataJSON();
    assert(assign.allows(body));
    assert.equal(body.expectedRevision, assigned?.revision ?? 0);
    assert.equal(body.source.id, collectionId);
    const copy = personalize(versions[body.source.revision - 1], body);
    assert(copy.ok);
    assigned = { ...copy.value, revision: body.expectedRevision + 1 };
    return respond({ id: collectionId, revision: assigned.revision });
  }
  if (path === l + '/content/' + collectionId) {
    assert.equal(url.searchParams.get('revision'), '1');
    return respond(assigned);
  }
  if (path === l + '/devices') {
    if (method === 'GET') return respond(devices);
    assert.deepEqual(request.postDataJSON(), { code: '019283' });
    devices = [{ id: 'tab', expiresAt: Date.now() + 60000 }];
    return respond(devices[0]);
  }
  if (path === l + '/devices/tab' && method === 'DELETE') {
    devices = [];
    return respond(true);
  }
  if (path === l + '/invitations') {
    if (method === 'GET') return respond(invites);
    const { email, role, expiresAt } = request.postDataJSON();
    invites = [{ id: 'invite', email, role, expiresAt, accepted: false }];
    return respond({ id: 'invite', token: 'sample-token' });
  }
  if (path === l + '/invitations/invite' && method === 'DELETE') {
    invites = [];
    return respond(true);
  }
  if (path === '/v1/invitations/accept') {
    assert.deepEqual(request.postDataJSON(), { token: 'shared-token' });
    workspaces.push({ id: 'other', name: 'other', kind: 'organization', owner: false });
    return respond({ id: 'other' });
  }
  if (path === '/v1/workspaces/other/learners')
    return respond([
      { id: 'shared', nickname: 'shared', group: null, permissions: ['learning.summary.read'] }
    ]);
  if (path === l + '/sessions' || path === secondary + '/sessions')
    return respond([{ id: 'one', revision: 1 }]);
  const info = {
    gameId: 'wordys-game',
    skillId: 'spelling',
    schemaVersion: 1,
    content: { id: collectionId, revision: 1 }
  };
  if (path === l + '/sessions/one/summary' || path === secondary + '/sessions/one/summary')
    return respond({
      ...info,
      updatedAt: Date.now(),
      correctedWords: 1,
      count: 5,
      metrics: { started: 1, errors: 1, hints: 0, completed: 1 }
    });
  if (path === l + '/sessions/one/events') {
    const word = { word: 'מים', beginner: false };
    const edit = { word: word.word, position: 1, removed: '', blocked: false, source: 'virtual' };
    const events = [
      { type: 'word.started', data: word },
      { type: 'word.edit', data: { ...edit, added: 'ט', errorAt: 1 } },
      { type: 'word.error', data: word },
      { type: 'word.edit', data: { ...edit, added: 'מ', errorAt: 0 } },
      { type: 'word.completed', data: word }
    ];
    return respond({
      ...info,
      redacted: false,
      events: events.map((event, i) => ({ ...event, id: 'e' + i, sequence: i + 1, at: 1000 + i }))
    });
  }
  assert.fail('Unexpected path ' + path);
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  page.setDefaultTimeout(7500);
  page.on('pageerror', (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on('dialog', (dialog) => dialog.accept());
  await page.route('**/*', (route) =>
    intercept(route).catch((error) => {
      console.error(error);
      errors.push(String(error));
      return route.abort();
    })
  );
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const field = (name: string) => page.getByLabel(name, { exact: true });
  const shown = (name: string) => page.getByText(name, { exact: true }).first().waitFor();
  async function checkLayout(step: string) {
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () =>
          document.documentElement.dir === 'rtl' &&
          document.documentElement.scrollWidth <= innerWidth
      ),
      step
    );
    if (process.env.DASHBOARD_CAPTURE)
      await page.screenshot({ path: '.localappdata/' + step + '.png', fullPage: true });
  }
  await page.goto(origin + '/?error=access_denied');
  await shown(t.loginError);
  await page.goto(origin);
  await button(t.login).waitFor();
  await checkLayout('login');
  await button(t.login).click();
  await field(t.workspaceName).fill('כיתת אור');
  await button(t.create).click();
  await field(t.nickname).fill('שחר');
  await button(t.newStudent).click();
  await button(t.addCollection).waitFor();
  // תלמיד חדש: כל האוספים המוכנים כבר מופיעים, בלי הקצאה ובלי הסתרה.
  for (const { data } of defaultCollections) await button(t.conceal + ': ' + data.title).waitFor();
  assert.equal(await page.getByText(t.concealed, { exact: true }).count(), 0);
  await checkLayout('ready');
  const [shelf] = defaultShelves;
  const [{ id: first, data: sweets }] = defaultCollections;
  await button(t.preview + ': ' + sweets.title).click();
  await page.locator('dialog .media img').waitFor();
  await page.getByRole('dialog').getByRole('button', { name: t.play, exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: t.play, exact: true }).waitFor();
  assert.equal(await page.getByRole('dialog').getByRole('alert').count(), 0);
  assert.deepEqual([...new Set(media)], ['chocolate.png', 'chocolate.wav']);
  await button(t.close).click();
  await button(t.conceal + ': ' + sweets.title).click();
  await button(t.reveal + ': ' + sweets.title).waitFor();
  assert.deepEqual(hidden, [first]);
  assert.equal(await page.getByText(t.concealed, { exact: true }).count(), 1);
  await button(t.concealAll + ': ' + shelf.name).click();
  await button(t.revealAll + ': ' + shelf.name).waitFor();
  assert.equal(hidden.length, shelf.boxes.length);
  await checkLayout('concealed');
  await page.setViewportSize({ width: 360, height: 800 });
  await checkLayout('ready-phone');
  await page.setViewportSize({ width: 1280, height: 840 });
  // ההסתרה נשמרת אצל התלמיד ונטענת מחדש מהשרת.
  const reloaded = page.waitForResponse((r) => r.url().endsWith(l + '/visibility'));
  await button(t.refresh).last().click();
  await reloaded;
  await button(t.revealAll + ': ' + shelf.name).waitFor();
  refuseHiding = true;
  await button(t.reveal + ': ' + sweets.title).click();
  await page.locator('.ready').first().getByRole('alert').waitFor();
  assert.equal(hidden.length, shelf.boxes.length);
  refuseHiding = false;
  await button(t.revealAll + ': ' + shelf.name).click();
  await button(t.concealAll + ': ' + shelf.name).waitFor();
  assert.deepEqual(hidden, []);
  assert.equal(await page.locator('.ready').getByRole('alert').count(), 0);
  await button(t.addCollection).click();
  await field(t.name).fill('במטבח');
  assert.equal(await field(t.target).count(), 1);
  assert.equal(await button(t.removeWord(1)).count(), 0);
  await field(t.target).fill('מים');
  await button(t.preview).click();
  await button(t.finish).click();
  for (const text of ['לחם', 'חלב']) {
    await button(t.addWord).click();
    assert.ok(
      await field(t.target)
        .last()
        .evaluate((el) => el === document.activeElement)
    );
    await field(t.target).last().fill(text);
  }
  await field(t.vocalized).first().fill('מַיִם');
  await field(t.spoken).first().fill('מַיִם');
  await field(t.image)
    .first()
    .setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: pixel });
  await page.locator('.media img').waitFor();
  await field(t.audio)
    .first()
    .setInputFiles({ name: 'sample.wav', mimeType: 'audio/wav', buffer: recording });
  await shown(t.attached);
  await checkLayout('editor');
  await page.setViewportSize({ width: 360, height: 800 });
  await checkLayout('narrow');
  await button(t.preview).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: t.play }).click();
  await dialog.getByRole('button', { name: t.play }).waitFor();
  assert.equal(await dialog.getByRole('alert').count(), 0);
  await field(t.try).fill('מים');
  await shown(t.right);
  await checkLayout('preview');
  await button(t.close).click();
  assert(!visits.some((url) => url.includes('/sessions')));
  await button(t.publish).click();
  await shown(t.published);
  assert.equal(versions[0].items[0].audio?.key, 'audio');
  assert.equal(await button(t.conceal + ': במטבח').count(), 0);
  await button(t.assign).click();
  await page.getByText(t.assignedOk, { exact: false }).waitFor();
  await button(t.conceal + ': במטבח').click();
  await button(t.reveal + ': במטבח').waitFor();
  assert.deepEqual(hidden, [collectionId]);
  await button(t.reveal + ': במטבח').click();
  await button(t.conceal + ': במטבח').waitFor();
  assert.deepEqual(hidden, []);
  await button(t.edit).click();
  await field(t.name).fill('מזון');
  await button(t.addWord).click();
  await field(t.target).last().fill('תפוח');
  await button(t.removeWord(2)).click();
  assert.equal(await field(t.target).nth(1).inputValue(), 'חלב');
  assert.ok(
    await field(t.target)
      .nth(1)
      .evaluate((el) => el === document.activeElement)
  );
  await button(t.addWord).click();
  await field(t.target).last().fill('סלט');
  await checkLayout('expanded');
  await button(t.publish).click();
  await button(t.prior).click();
  await button(t.restore).waitFor();
  assert.equal(assigned?.title, 'במטבח');
  assert.equal(assigned?.items.length, 3);
  assert.equal(versions[1].items.length, 4);
  assert.deepEqual(versions[1].items.slice(0, 2), [versions[0].items[0], versions[0].items[2]]);
  assert.equal(new Set(versions[1].items.map((item) => item.id)).size, 4);
  await button(t.back).click();
  await button(t.edit).click();
  conflict = true;
  await field(t.name).fill('טיוטה');
  await button(t.publish).click();
  await shown('other revision');
  assert.equal(await field(t.name).inputValue(), 'טיוטה');
  await button(t.load).click();
  await button(t.back).click();
  await button(t.devices).click();
  await page.getByText(t.withCode, { exact: true }).click();
  await field(t.code).fill('019283');
  await button(t.pair).click();
  await shown(t.paired);
  await button(t.unpair).click();
  await shown(t.unpaired);
  await button(t.team).click();
  await field(t.email).fill('guest@example.test');
  await field(t.valid).fill('2099-12-10T12:30');
  await button(t.invite).click();
  await field(t.token).waitFor();
  assert.equal(await field(t.token).inputValue(), 'sample-token');
  await checkLayout('invite');
  await button(t.revoke).click();
  await shown(t.revoked);
  await button(t.report).click();
  await button(t.details).click();
  await shown(t.typing);
  await checkLayout('phone-report');
  await page.setViewportSize({ width: 1280, height: 840 });
  await checkLayout('report');
  assert.equal(await page.locator('.metrics.large dd').last().textContent(), '1');
  await button(t.join).click();
  await field(t.inviteCode).fill('shared-token');
  await button(t.joinAction).click();
  await shown(t.summaryOnly);
  await shown(t.correctedWords);
  assert.equal(await button(t.details).count(), 0);
  assert.equal(await button(t.team).count(), 0);
  assert.equal(await button(t.data).count(), 0);
  assert.equal(await button(privacyText.pending).count(), 0);
  assert(!visits.some((url) => url.includes(secondary) && /(events|content)/.test(url)));
  await page.getByRole('combobox', { name: t.workspace, exact: true }).selectOption('example');
  await button(t.edit).waitFor();
  await button(t.logout).click();
  await button(t.login).waitFor();
  assert(!authenticated);
  assert.deepEqual(errors, []);
  await testLetterReports(browser);
  console.log('Dashboard browser flow passed');
  await checkPrivacy(browser);
} finally {
  await browser.close();
}

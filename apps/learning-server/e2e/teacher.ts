import type { Page } from 'playwright';
import assert from 'node:assert/strict';
import { type } from 'arktype';
import { lang as t } from '../../teacher-dashboard/src/lib/language';
import { teacherApi } from './access';
import { checkLayout, type examples } from './fixtures';

function controls(page: Page) {
  return {
    button: (name: string) => page.getByRole('button', { name, exact: true }),
    field: (name: string) => page.getByLabel(name, { exact: true }),
    shown: (name: string) => page.getByText(name, { exact: true }).first().waitFor()
  };
}
export async function login(page: Page, origin: string, account: 'owner' | 'viewer') {
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(origin);
  await controls(page).button(t.login).click();
  await page.locator('button[value="' + account + '"]').click();
  await page.waitForURL(origin + '/');
  await controls(page).field(t.workspaceName).waitFor();
}

export async function createLesson(page: Page, files: Awaited<ReturnType<typeof examples>>) {
  const { button, field, shown } = controls(page);
  await field(t.workspaceName).fill('כיתת אור');
  await button(t.create).click();
  await field(t.nickname).fill('שחר');
  await button(t.newStudent).click();
  await button(t.addCollection).click();
  await field(t.name).fill('במטבח');
  for (const [i, example] of files.entries()) {
    if (i > 0) await button(t.addWord).click();
    await field(t.target).nth(i).fill(example.text);
    await field(t.vocalized).nth(i).fill(example.vocalized);
    await field(t.spoken).nth(i).fill(example.vocalized);
    await field(t.image).nth(i).setInputFiles(example.image);
    await page.locator('.media img').nth(i).waitFor();
    await field(t.audio).nth(i).setInputFiles(example.audio);
    await page.getByText(t.attached, { exact: true }).nth(i).waitFor();
  }
  await checkLayout(page, 'teacher-editor');
  await page.setViewportSize({ width: 360, height: 800 });
  await checkLayout(page, 'teacher-narrow');
  await button(t.preview).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: t.play }).click();
  await dialog.getByRole('button', { name: t.play }).waitFor();
  assert.equal(await dialog.getByRole('alert').count(), 0);
  await field(t.try).fill(files[0].text);
  await shown(t.right);
  await button(t.close).click();
  await page.setViewportSize({ width: 1366, height: 768 });
  await button(t.publish).click();
  await shown(t.published);
  const api = teacherApi(page);
  const rows = type({ id: 'string' }).array();
  const w =
    '/v1/workspaces/' + type({ workspaces: rows }).assert(await api('/v1/me')).workspaces[0].id;
  const path = w + '/learners/' + rows.assert(await api(w + '/learners'))[0].id;
  const id = rows.assert(await api(w + '/content'))[0].id;
  const { items } = type({
    items: type({ image: { key: 'string', version: 'string' }, audio: { key: 'string' } }).array()
  }).assert(await api(w + '/content/' + id));
  assert.equal(items.length, 3);
  const image = items[0].image;
  return {
    path,
    asset: path + '/media/' + image.key + '/' + image.version + '?contentId=' + id + '&revision=1'
  };
}

export async function approve(page: Page, code: string) {
  const { button, field, shown } = controls(page);
  await button(t.devices).click();
  // הצימוד בקוד הוא חלופה מקופלת מתחת לקישור.
  if (!(await field(t.code).isVisible())) await page.getByText(t.withCode, { exact: true }).click();
  await field(t.code).fill(code);
  await button(t.pair).click();
  await shown(t.paired);
  await page.getByText(t.pendingPair, { exact: false }).waitFor();
  await button(t.practice).click();
}
export async function assign(page: Page) {
  const { button } = controls(page);
  await button(t.assign).click();
  await page.getByText(t.assignedOk, { exact: false }).waitFor();
}
export async function edit(page: Page) {
  const { button, field, shown } = controls(page);
  await button(t.edit).click();
  await field(t.name).fill('מזון');
  await button(t.addWord).click();
  await field(t.target).nth(3).fill('לחם');
  await button(t.publish).click();
  await shown(t.published);
}
export async function report(page: Page) {
  const { button, shown } = controls(page);
  await button(t.report).click();
  await button(t.details).click();
  await shown(t.typing);
  const row = page.locator('article').filter({ hasText: 'במטבח' });
  assert.ok((await row.innerText()).includes(t.assignedVersion + ' 1'));
  assert.equal(await page.locator('.metrics.large dd').last().textContent(), '1');
  await checkLayout(page, 'teacher-report');
  await page.setViewportSize({ width: 360, height: 800 });
  await checkLayout(page, 'teacher-report-narrow');
  await page.setViewportSize({ width: 1366, height: 768 });
}
export async function revoke(page: Page) {
  const { button, shown } = controls(page);
  await button(t.devices).click();
  await shown(t.untilRevoked);
  await button(t.unpair).click();
  await shown(t.unpaired);
  await button(t.logout).click();
  await button(t.login).waitFor();
  await teacherApi(page)('/v1/me', 'GET', undefined, 401);
}

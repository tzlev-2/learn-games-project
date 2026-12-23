import type { Page } from 'playwright';
import assert from 'node:assert/strict';
import { checkLayout, words } from './fixtures';

/** תצורת מורשת אמיתית שבה המילה מוסתרת והמשחק מציע כפתור רמז. */
export async function wordSettings(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('wordys-settings'))
      localStorage.setItem(
        'wordys-settings',
        JSON.stringify({
          schemaVersion: 4,
          wordDisplayMode: 'hidden',
          hintEnabled: true,
          hintDuration: 1500,
          hintCooldown: 0,
          cardRepetitions: 1,
          virtualKeyboardMode: 'full',
          boosterEnabled: false,
          beginnerMode: false,
          errorFeedback: true,
          highlightCurrentChar: true
        })
      );
  });
}

/** הקשה שגויה אחת, תיקון והשלמה מול המקלדת של המשחק עצמו. */
export async function practice(page: Page, expected = words.map((word) => word.text)) {
  const input = page.getByRole('textbox', { name: language.game.inputLabel, exact: true });
  await input.waitFor();
  await page.waitForSelector('.game-container[data-phase="answering"]');
  const image = page.locator('#imageSection img');
  await image.evaluate((img: HTMLImageElement) => img.decode());
  const seen = new Set<string>();
  for (let i = 0; i < expected.length; i++) {
    await page.waitForSelector('.game-container[data-phase="answering"]');
    const target = await image.getAttribute('alt');
    assert.ok(target && expected.includes(target));
    assert.ok(!seen.has(target));
    seen.add(target);
    assert.ok((await image.getAttribute('src'))?.startsWith('blob:'));
    if (!i) {
      await page.getByRole('button', { name: language.game.requestHint, exact: true }).click();
      await checkLayout(page, 'tablet-game');
      await input.fill('ז');
      if (await input.inputValue()) await input.fill('');
    }
    for (const letter of target) {
      await page.getByRole('button', { name: letter, exact: true }).click();
    }
    if (i + 1 < expected.length)
      await page.waitForFunction(
        (previous) => document.querySelector('#imageSection img')?.getAttribute('alt') !== previous,
        target
      );
  }
  await page.waitForSelector('.game-container[data-phase="completed"]');
}

export async function privateCacheCheck(page: Page) {
  const cached = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const key of await caches.keys()) {
      for (const request of await (await caches.open(key)).keys()) {
        urls.push(new URL(request.url).pathname);
      }
    }
    return urls;
  });
  assert.ok(cached.length > 0);
  assert.ok(cached.every((path) => !path.startsWith('/v1/') && !path.startsWith('/api/auth/')));
  assert.equal((await page.context().cookies()).length, 0);
}

import { deviceText, language } from '../../wordys-game/src/lib/services/language';

/** שער הצוות על גלגל השיניים: לחיצה, המתנה ולחיצה כפולה. */
export async function openSettings(page: Page, label: string) {
  const gear = page.getByRole('button', { name: label, exact: true });
  await gear.click();
  await page.waitForTimeout(950);
  await gear.dblclick();
  await page.waitForURL(/\/settings(\?|$)/);
}

/** חיבור, עדכון ומצב המסירה נמצאים רק בהגדרות, ולא במסך התלמיד. */
export async function deviceSettings(page: Page) {
  for (const control of [deviceText.manage, deviceText.refresh, deviceText.untilRevoked])
    assert.equal(await page.getByText(control, { exact: true }).count(), 0);
  await openSettings(page, language.settingsLabel);
  await page.locator('[data-device-settings]').waitFor();
}

export async function beginPairing(page: Page, origin: string) {
  await page.goto(origin + '/select');
  await deviceSettings(page);
  await page.getByText(deviceText.pair, { exact: true }).click();
  const code = (await page.locator('[data-pair-code]').innerText()).trim();
  assert.match(code, /^\d{8}$/);
  return code;
}

export async function claimPairing(page: Page) {
  await page.getByText(deviceText.claim, { exact: true }).click();
  await page.getByText(deviceText.untilRevoked, { exact: true }).waitFor();
  const track = page.getByRole('checkbox', { name: deviceText.tracking });
  await track.waitFor();
  assert.equal(await track.isChecked(), false);
  await track.check();
  await page.locator('[data-delivery=idle]').filter({ hasText: deviceText.sent }).waitFor();
  await page.goBack();
  await page.getByRole('heading', { name: deviceText.title }).waitFor();
}

export async function synchronize(page: Page) {
  await deviceSettings(page);
  await page.getByText(deviceText.refresh, { exact: true }).click();
  await page.locator('[data-download=ready]').waitFor();
  await page.locator('[data-offline-ready=true]').waitFor();
  await page.goBack();
  await page.getByRole('heading', { name: deviceText.title }).waitFor();
}

export async function offlineLibrary(page: Page, origin: string) {
  const res = await page.goto(origin + '/');
  assert.ok(res?.fromServiceWorker());
  await page.getByRole('button', { name: language.startButton, exact: true }).click();
  await page.locator('[data-assignment]').waitFor();
  // גם האוספים המוכנים נפתחים ללא רשת, והתמונות שלהם מגיעות מהעותק השמור.
  const covers = page.locator('a[href*="/select/"] img[src^="blob:"]');
  await covers.first().waitFor();
  await privateCacheCheck(page);
}

export async function savedLocally(page: Page) {
  await page
    .locator('[data-delivery]')
    .filter({
      hasText: deviceText.pending,
      hasNotText: deviceText.saving
    })
    .waitFor();
}

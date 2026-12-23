import type { Page } from 'playwright';
import assert from 'node:assert/strict';
import { language, teacherText as t } from '../../find-letter-game/src/lib/services/language';
import { offline } from '../../find-letter-game/src/lib/components/language';
import { checkLayout } from './fixtures';
import { openSettings, privateCacheCheck } from './practice';

export async function letterPanel(page: Page) {
  // מסך הפתיחה אינו מציע חיבור. הוא נמצא רק מאחורי שער ההגדרות.
  await page.getByRole('button', { name: language.startButtonLabel }).waitFor();
  assert.equal(await page.locator('[data-pairing]').count(), 0);
  await openSettings(page, language.settingsLabel);
  await page.locator('[data-pairing]').click();
  const panel = page.getByRole('dialog', { name: t.manage });
  await panel.waitFor();
  return panel;
}

/** סוגר את חלון החיבור וחוזר מההגדרות למסך הפתיחה. */
export async function closePanel(page: Page) {
  await page
    .getByRole('dialog', { name: t.manage })
    .getByRole('button', { name: t.close })
    .click();
  await page.goBack();
  await page.getByRole('button', { name: language.startButtonLabel }).waitFor();
}

export async function startCode(page: Page) {
  const panel = await letterPanel(page);
  await panel.getByRole('button', { name: offline.prepare }).click();
  await panel.getByText(offline.ready, { exact: true }).waitFor();
  await panel.getByText(offline.recordings(4, 4), { exact: true }).waitFor();
  await panel.getByRole('button', { name: t.pairing }).click();
  const code = (await panel.locator('[data-pair-code]').innerText()).trim();
  assert.match(code, /^\d{8}$/);
  return code;
}

export async function lessonSettings(page: Page) {
  // בודקים גם קריאה מהגדרות קודמות במכשיר חדש.
  await page.addInitScript(() => {
    if (localStorage.getItem('learn-booster-profiles:v1')) return;
    localStorage.setItem(
      'find-letter-game-settings',
      JSON.stringify({
        schemaVersion: 5,
        selectedLetterIds: ['ba', 'ga'],
        selectedVowels: ['none', 'patah'],
        gridSize: '2x3',
        autoSpeakOnNewRound: true,
        voiceEnabled: true,
        avoidSimilar: false,
        cooldownMs: 500,
        questionsPerBoard: 4,
        boardsPerSet: 1,
        boosterEnabled: false
      })
    );
  });
}

export async function waitForShell(page: Page) {
  await page.waitForFunction(() => {
    const sw = navigator.serviceWorker.controller;
    return (
      sw?.state === 'activated' &&
      /^(?:\/games)?\/find-letter\/service-worker\.js$/.test(new URL(sw.scriptURL).pathname)
    );
  });
  await privateCacheCheck(page);
}

export async function playLetters(page: Page) {
  // בחירת סדר קבוע לערבוב בלבד. הלוח והלחיצות שייכים למשחק הרגיל.
  await page.evaluate(() => {
    Math.random = () => 0.99999;
  });
  await page.getByRole('button', { name: language.startButtonLabel }).click();
  const cards = page.locator('.letter-card');
  await cards.first().waitFor();
  const board = await cards.evaluateAll((buttons) =>
    buttons.map((b) => b.getAttribute('data-card-id')!)
  );
  assert.deepEqual(board.slice().sort(), ['b__none', 'ba', 'g__none', 'ga']);
  await checkLayout(page, 'letter-board');
  const labels = (await cards.allTextContents()).map((label) => label.trim());
  const expected: { target: string; selected: string; correct: boolean; attempt: number }[] = [];
  for (const [index, target] of board.entries()) {
    await page.locator('.letter-card:enabled').first().waitFor();
    const wrong = target === 'ba' || target === 'b__none';
    if (wrong) {
      const other = board.findIndex((id) => id !== target && id.startsWith('b'));
      await cards.nth(other).click();
      await page.locator('.letter-card.lbk-anim-shake').waitFor();
      expected.push({ target, selected: board[other], correct: false, attempt: 1 });
      assert.deepEqual(
        await cards.evaluateAll((rows) => rows.map((b) => b.getAttribute('data-card-id'))),
        board
      );
    }
    await cards.nth(index).click();
    await page.locator('.letter-card.success').waitFor();
    expected.push({ target, selected: target, correct: true, attempt: wrong ? 2 : 1 });
  }
  return { expected, board, labels };
}

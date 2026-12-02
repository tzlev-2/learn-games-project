import { test, expect } from './_helpers/fixtures';
import {
	assertCompletionOnce,
	assertBoosterNumericDraft,
	assertSmallKeyboardAndNumericDraft,
	assertRouteRecovery,
	assertCompositionAndHint,
	assertPauseAndSettings,
	assertUnicodeKeyboard
} from './_helpers/session';

test('השלמה ננעלת לפני השמע גם באירועי קלט כפולים', async ({ page, errorTracker }) => {
	await assertCompletionOnce(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});
test('רמז והרכבת קלט משתמשים באותה החלטת השלמה', async ({ page, errorTracker }) => {
	await assertCompositionAndHint(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});
test('סימן Unicode יחיד נשמר במחיקה, בקידומת ובמקלדת הממוקדת', async ({ page, errorTracker }) => {
	await assertUnicodeKeyboard(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});
test('ניהול וניווט אחורה שומרים מופע, קלט והתקדמות', async ({ page, errorTracker }) => {
	await assertPauseAndSettings(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

test('מקלדת מלאה צרה משלימה מקף וספרות ומספר לא תקין נשאר טיוטה', async ({
	page,
	errorTracker
}) => {
	await assertSmallKeyboardAndNumericDraft(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});
test('כתובת משחק חסרה ובחירה ריקה מובילות לשחזור תקין', async ({ page, errorTracker }) => {
	await assertRouteRecovery(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

test('טיוטות מספריות של המחזק אינן נשמרות עד אימות מלא', async ({ page, errorTracker }) => {
	await assertBoosterNumericDraft(page, 'http://localhost:4173');
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

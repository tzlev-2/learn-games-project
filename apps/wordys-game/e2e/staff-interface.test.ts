import { test, expect } from './_helpers/fixtures';
import { prepareSessionQA } from './_helpers/session';

const baseURL = 'http://localhost:4173';

for (const viewport of [
	{ width: 390, height: 844 },
	{ width: 1366, height: 768 }
]) {
	test(`טופסי צוות שומרים צפיפות, ערכים ופוקוס ברוחב ${viewport.width}`, async ({
		page,
		errorTracker
	}) => {
		await page.setViewportSize(viewport);
		await prepareSessionQA(page, { display: 'hidden' });
		await page.goto(`${baseURL}/admin/settings`);
		const keyboardMode = page.getByRole('combobox', { name: 'מקלדת וירטואלית', exact: true });
		const duration = page.getByRole('textbox', { name: 'משך הרמז (שניות)', exact: true });
		// הגנה על הרגרסיה: פקד צוות אינו מקבל מינימום של משחק תלמיד.
		expect((await keyboardMode.boundingBox())?.height).toBeLessThan(48);
		expect((await duration.boundingBox())?.height).toBeLessThan(48);
		await duration.fill('2.5');
		await duration.press('Tab');
		await page.getByRole('switch', { name: 'הפעלת חיזוקים', exact: true }).check();
		await page.locator('#mode').selectOption('site');
		const site = page.locator('#boosterUrl');
		await expect(site).toBeVisible();
		expect((await site.boundingBox())?.width).toBeGreaterThan(
			(await duration.boundingBox())?.width ?? 0
		);
		await site.fill('https://example.org/practice');
		await site.press('Tab');
		// מסך הקיט שומר אחרי debounce; רענון נעשה רק לאחר כתיבה מאומתת.
		await expect
			.poll(() =>
				page.evaluate(() => {
					const state = JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}');
					return state.profiles?.[state.activeProfileId]?.boosterConfig?.booster?.siteUrl;
				})
			)
			.toBe('https://example.org/practice');
		await expect
			.poll(() =>
				page.evaluate(() => {
					const state = JSON.parse(localStorage.getItem('learn-booster-profiles:v1') ?? '{}');
					return state.generalGameSettings?.['wordys-game']?.data?.hintDuration;
				})
			)
			.toBe(2500);
		await page.reload();
		await expect(site).toHaveValue('https://example.org/practice');
		await expect(duration).toHaveValue('2.5');
		await keyboardMode.focus();
		await expect(keyboardMode).toBeFocused();
		expect(await keyboardMode.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
		expect(
			(await page.getByRole('button', { name: 'הצגת דוגמה', exact: true }).boundingBox())?.height
		).toBeLessThan(48);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});

	test(`פעולות ניהול קומפקטיות עורכות ושומרות מדף וקופסה ברוחב ${viewport.width}`, async ({
		page,
		errorTracker
	}) => {
		await page.setViewportSize(viewport);
		await prepareSessionQA(page);
		await page.goto(`${baseURL}/admin/shelves`);
		const shelf = page.getByRole('article').first();
		const edit = shelf.getByRole('button', { name: 'ערוך שם וצבע', exact: true });
		expect((await edit.boundingBox())?.height).toBeLessThan(48);
		await edit.focus();
		await expect(edit).toBeFocused();
		await edit.press('Enter');
		const name = shelf.getByRole('textbox', { name: 'שם', exact: true });
		await name.fill('מדף לצוות');
		await shelf.getByRole('button', { name: 'שמור', exact: true }).click();
		await page.reload();
		await expect(shelf.getByRole('heading', { name: 'מדף לצוות', exact: true })).toBeVisible();
		await shelf.getByRole('link', { name: 'פתח מדף', exact: true }).click();
		await expect(page).toHaveURL(`${baseURL}/admin/shelves/qa-session`);
		const box = page.getByRole('article').first();
		await box.getByRole('button', { name: 'ערוך שם וצבע', exact: true }).click();
		await box.getByRole('textbox', { name: 'שם', exact: true }).fill('קופסה לצוות');
		await box.getByRole('button', { name: 'שמור', exact: true }).click();
		await page.reload();
		await expect(box.getByRole('heading', { name: 'קופסה לצוות', exact: true })).toBeVisible();
		await box.getByRole('link', { name: 'פתח קופסה', exact: true }).click();
		await expect(page).toHaveURL(`${baseURL}/admin/shelves/qa-session/qa-box`);
		const word = page.getByRole('textbox', { name: 'מילה', exact: true });
		expect((await word.boundingBox())?.height).toBeLessThan(48);
		await page.getByRole('button', { name: 'ערוך כרטיס', exact: true }).click();
		await word.fill('מילה לצוות');
		await page.getByRole('button', { name: 'עדכן', exact: true }).click();
		await page.reload();
		await expect(
			page.getByRole('heading', { level: 4, name: 'מילה לצוות', exact: true })
		).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});
}

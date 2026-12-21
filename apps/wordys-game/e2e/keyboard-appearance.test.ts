import { test, expect } from './_helpers/fixtures';
import { prepareSessionQA } from './_helpers/session';

const baseURL = 'http://localhost:4173';
// סדר המקור מימין לשמאל; מחיקה מימין לשורה העליונה ורווח מתחת לאותיות.
const originalRows = ["פםןוטארק'", ',ףךלחיעכגדש', '.ץתצמנהבסז'];

for (const viewport of [
	{ width: 320, height: 568 },
	{ width: 390, height: 844 },
	{ width: 1024, height: 768 },
	{ width: 1366, height: 768 }
]) {
	test(`שורות המקלדת נשארות קבועות במצב ממוקד וברוחב ${viewport.width}`, async ({
		page,
		errorTracker
	}) => {
		await page.setViewportSize(viewport);
		await prepareSessionQA(page, { word: 'בית-ספר 2' });
		const gameURL = `${baseURL}/game/qa-session/qa-box?cards=apple`;
		await page.goto(gameURL);
		const keyboard = page.getByRole('group', { name: 'מקלדת מסך' });
		await expect(keyboard).toBeVisible();
		async function positions() {
			return keyboard.evaluate((element) => {
				const origin = element.getBoundingClientRect();
				return Object.fromEntries(
					Array.from(element.querySelectorAll('button')).map((button) => {
						const rect = button.getBoundingClientRect();
						return [
							button.ariaLabel,
							{ x: rect.x - origin.x, y: rect.y - origin.y, width: rect.width, height: rect.height }
						];
					})
				);
			});
		}
		const full = await positions();
		const rowTops = originalRows.map((row) => full[Array.from(row)[0]].y);
		expect(rowTops[0]).toBeLessThan(rowTops[1]);
		expect(rowTops[1]).toBeLessThan(rowTops[2]);
		for (const row of originalRows) {
			const characters = Array.from(row);
			for (let index = 0; index < characters.length; index++) {
				const rect = full[characters[index]];
				expect(rect.y).toBe(full[characters[0]].y);
				expect(rect.x).toBeGreaterThanOrEqual(0);
				expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width);
				if (index > 0) expect(rect.x + rect.width).toBeLessThan(full[characters[index - 1]].x);
			}
		}
		expect(full['מחק'].y).toBe(rowTops[0]);
		expect(full['מחק'].x).toBeGreaterThan(full['פ'].x);
		expect(full['רווח'].y).toBeGreaterThan(rowTops[2]);
		await page.goto(`${baseURL}/admin/settings`);
		await page
			.getByRole('combobox', { name: 'מקלדת וירטואלית', exact: true })
			.selectOption('focused');
		await page.goto(gameURL);
		await expect(keyboard).toBeVisible();
		expect(await positions()).toEqual(full);
		await expect(keyboard.locator('button[aria-label="ז"]')).toBeDisabled();
		await expect(keyboard.locator('button[aria-label="ז"]')).toHaveAttribute('aria-hidden', 'true');
		await expect(keyboard.getByRole('button', { name: 'ב', exact: true })).toBeEnabled();
		for (const symbol of ['-', '2'])
			await expect(keyboard.getByRole('button', { name: symbol, exact: true })).toBeEnabled();
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});
}

test('מתג קומפקטי שומר מצב בלחיצה על התווית ובמקלדת, כולל מתג הרמז', async ({
	page,
	errorTracker
}) => {
	await prepareSessionQA(page);
	await page.goto(`${baseURL}/admin/settings`);
	const toggle = page.getByRole('switch', { name: 'מצב מתחילים', exact: true });
	await expect(toggle).not.toBeChecked();
	const rect = await toggle.boundingBox();
	expect(rect?.width).toBe(44);
	expect(rect?.height).toBe(24);
	const row = page.getByRole('group', { name: 'מצב מתחילים', exact: true });
	expect((await row.boundingBox())?.height).toBeGreaterThan(rect?.height ?? 0);
	await row.getByText('מצב מתחילים', { exact: true }).click();
	await expect(toggle).toBeChecked();
	await page.reload();
	await expect(toggle).toBeChecked();
	await toggle.focus();
	await expect(toggle).toBeFocused();
	expect(await toggle.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid');
	await toggle.press('Space');
	await expect(toggle).not.toBeChecked();
	await page.reload();
	await expect(toggle).not.toBeChecked();
	await page.getByRole('combobox', { name: 'מצב תצוגת מילה', exact: true }).selectOption('hidden');
	const hint = page.getByRole('switch', { name: 'הפעלת מנגנון רמז', exact: true });
	await expect(hint).toBeChecked();
	expect((await hint.boundingBox())?.height).toBe(24);
	await hint.press('Space');
	await expect(hint).not.toBeChecked();
	await page.reload();
	await expect(hint).not.toBeChecked();
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

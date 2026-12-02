import { test, expect } from './_helpers/fixtures';
import { prepareSessionQA } from './_helpers/session';

for (const [width, height] of [
	[1920, 1080],
	[1366, 768],
	[1097, 685],
	[1024, 768],
	[768, 1024],
	[390, 844],
	[844, 390],
	[320, 568]
]) {
	test(`משחק ללא גלילה וחיתוך ב־${width}×${height}`, async ({ page, errorTracker }) => {
		await page.setViewportSize({ width, height });
		await prepareSessionQA(page, { word: 'אני רוצה לשתות מים', repetitions: 1 });
		await page.goto('/game/qa-session/qa-box?cards=apple');
		await expect(page.locator('.cube')).toHaveCount(Array.from('אני רוצה לשתות מים').length);
		await expect
			.poll(() =>
				page
					.locator('.cube')
					.first()
					.evaluate((element) => element.getBoundingClientRect().width)
			)
			.toBeGreaterThan(20);
		const metrics = await page.evaluate(() => {
			const rect = (element: Element) => {
				const r = element.getBoundingClientRect();
				return {
					x: r.x,
					y: r.y,
					right: r.right,
					bottom: r.bottom,
					width: r.width,
					height: r.height
				};
			};
			return {
				width: document.documentElement.scrollWidth,
				height: document.documentElement.scrollHeight,
				cubes: [...document.querySelectorAll('.cube')].map(rect),
				controls: [
					...document.querySelectorAll('header button, #imageSection img, input, .keyboard button')
				].map(rect),
				keyboard: rect(document.querySelector('.keyboard')!),
				input: rect(document.querySelector('input')!)
			};
		});
		expect(metrics.width).toBe(width);
		expect(metrics.height).toBe(height);
		for (const box of [...metrics.cubes, ...metrics.controls]) {
			expect(box.x).toBeGreaterThanOrEqual(-1);
			expect(box.y).toBeGreaterThanOrEqual(-1);
			expect(box.right).toBeLessThanOrEqual(width + 1);
			expect(box.bottom).toBeLessThanOrEqual(height + 1);
		}
		for (const cube of metrics.cubes) expect(Math.abs(cube.width - cube.height)).toBeLessThan(0.1);
		expect(metrics.input.bottom).toBeLessThan(metrics.keyboard.y);
		await expect(page.getByRole('progressbar', { name: 'מילים שהושלמו' })).toHaveAttribute(
			'aria-valuemax',
			'1'
		);
		await page.mouse.wheel(0, 500);
		expect(await page.evaluate(() => scrollY)).toBe(0);
		for (const char of 'אני רוצה לשתות מים')
			await page
				.getByRole('group', { name: 'מקלדת מסך' })
				.getByRole('button', { name: char === ' ' ? 'רווח' : char, exact: true })
				.click();
		await expect(page.locator('[data-phase="completed"]')).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
		const replay = page.getByRole('button', { name: '🔄 שחק שוב' });
		const bounds = await replay.boundingBox();
		expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height);
		await replay.click();
		await expect(page.locator('.cube')).toHaveCount(Array.from('אני רוצה לשתות מים').length);
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});
}

test('רמז בצינון ושני פסי התקדמות נכנסים גם בטלפון צר', async ({ page, errorTracker }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await prepareSessionQA(page, { word: 'תה', display: 'hidden', repetitions: 2 });
	await page.addInitScript(() => {
		const settings = JSON.parse(localStorage.getItem('wordys-settings') ?? '{}');
		localStorage.setItem(
			'wordys-settings',
			JSON.stringify({ ...settings, boosterEnabled: true, hintCooldown: 4 })
		);
	});
	await page.goto('/game/qa-session/qa-box?cards=apple');
	await expect(page.getByRole('progressbar')).toHaveCount(2);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	const before = await input.boundingBox();
	await page.getByRole('button', { name: 'קבל רמז' }).click();
	await expect(page.locator('.hint-cooldown')).toBeVisible();
	const after = await input.boundingBox();
	expect(after).toEqual(before);
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(568);
	for (const element of await page
		.locator('header button, .hint-cooldown, .cube, .keyboard button')
		.all()) {
		const box = await element.boundingBox();
		expect(box!.x).toBeGreaterThanOrEqual(0);
		expect(box!.x + box!.width).toBeLessThanOrEqual(321);
		expect(box!.y + box!.height).toBeLessThanOrEqual(569);
	}
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

test('מגיב לצמצום השטח הגלוי ולהחלפת כיוון בזמן משחק', async ({ page, errorTracker }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await prepareSessionQA(page, { word: 'אנציקלופדיה', keyboard: 'none' });
	await page.goto('/game/qa-session/qa-box?cards=apple');
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	await expect(input).toBeEnabled();
	await input.fill('אנ');
	await page.evaluate(() => {
		Object.defineProperty(window.visualViewport!, 'height', { get: () => 360, configurable: true });
		window.visualViewport!.dispatchEvent(new Event('resize'));
	});
	await expect
		.poll(() =>
			page.locator('.game-container').evaluate((element) => element.getBoundingClientRect().height)
		)
		.toBe(360);
	for (const element of await page.locator('.cube, input, #imageSection img').all()) {
		const box = await element.boundingBox();
		expect(box!.y + box!.height).toBeLessThanOrEqual(361);
	}
	await page.evaluate(() => {
		Reflect.deleteProperty(window.visualViewport!, 'height');
		window.visualViewport!.dispatchEvent(new Event('resize'));
	});
	await page.setViewportSize({ width: 844, height: 390 });
	await expect(input).toHaveValue('אנ');
	await expect
		.poll(() =>
			page.locator('.game-container').evaluate((element) => element.getBoundingClientRect().height)
		)
		.toBe(390);
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(390);
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

test('מקלדת עם כמה שורות סימנים נוספים נשארת כולה בתוך המסך', async ({ page, errorTracker }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	const word = 'אב 1234567890+-*/=';
	await prepareSessionQA(page, { word, repetitions: 1, keyboard: 'focused' });
	await page.goto('/game/qa-session/qa-box?cards=apple');
	await expect(page.locator('.extra-keys')).toHaveCount(2);
	const input = page.getByRole('textbox', { name: 'הקלדת המילה' });
	for (const key of await page.locator('.keyboard button').all()) {
		const box = await key.boundingBox();
		expect(box!.y + box!.height).toBeLessThanOrEqual(569);
	}
	let prefix = '';
	for (const char of word) {
		await page
			.getByRole('group', { name: 'מקלדת מסך' })
			.getByRole('button', { name: char === ' ' ? 'רווח' : char, exact: true })
			.click();
		prefix += char;
		await expect(input).toHaveValue(prefix);
	}
	await expect(page.locator('[data-phase="completed"]')).toBeVisible();
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(568);
	expect(errorTracker.pageErrors).toEqual([]);
	expect(errorTracker.consoleErrors).toEqual([]);
});

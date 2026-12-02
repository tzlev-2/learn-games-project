import type { Page } from '@playwright/test';
import { test, expect } from './_helpers/fixtures';
import { prepareSessionQA } from './_helpers/session';

async function prepareRewardHeaderQA(page: Page, repetitions: number) {
	await prepareSessionQA(page, { word: 'תה', repetitions });
	await page.addInitScript(() => {
		const settings = JSON.parse(localStorage.getItem('wordys-settings') ?? '{}');
		localStorage.setItem('wordys-settings', JSON.stringify({ ...settings, boosterEnabled: true }));
		localStorage.setItem(
			'learn-booster-config',
			JSON.stringify({ schemaVersion: 2, turnsPerReward: 3 })
		);
	});
}

const viewports = [
	[1920, 1080],
	[1366, 768],
	[1097, 685],
	[1143, 1063],
	[1024, 768],
	[768, 1024],
	[390, 844],
	[844, 390],
	[320, 568]
] as const;

for (const [width, height] of viewports) {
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
				rows: [...document.querySelectorAll('.word-row')].map(
					(row) => row.querySelectorAll('.cube').length
				),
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
		let end = 0;
		for (const length of metrics.rows.slice(0, -1)) {
			end += length;
			expect(Array.from('אני רוצה לשתות מים')[end - 1]).toBe(' ');
		}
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
		await expect(page.getByRole('group', { name: 'מילים שהושלמו' }).locator('bdi')).toHaveText(
			'0/1'
		);
		await expect(page.locator('header').getByRole('progressbar')).toHaveCount(0);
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

for (const [width, height] of viewports) {
	test(`פס המחזק יחיד וממורכז ומונה המילים טקסטואלי ב־${width}×${height}`, async ({
		page,
		errorTracker
	}) => {
		await page.setViewportSize({ width, height });
		await prepareRewardHeaderQA(page, 2);
		await page.goto('/game/qa-session/qa-box?cards=apple');
		const bars = page.locator('header').getByRole('progressbar');
		await expect(bars).toHaveCount(1);
		await expect(bars).toHaveAttribute('aria-label', 'עד המחזק');
		await expect(bars).toHaveAttribute('aria-valuemax', '3');
		await expect(bars).toHaveAttribute('aria-valuenow', '0');
		const counter = page.getByRole('group', { name: 'מילים שהושלמו' }).locator('bdi');
		await expect(counter).toHaveText('0/2');
		const bar = (await bars.boundingBox())!;
		expect(Math.abs(bar.x + bar.width / 2 - width / 2)).toBeLessThan(1);
		// פס דק ושקט; הכיתוב לצדו או מתחתיו — לעולם לא מעליו.
		expect(bar.height).toBeGreaterThanOrEqual(14);
		expect(bar.height).toBeLessThanOrEqual(24);
		const caption = (await page.locator('header .caption').boundingBox())!;
		expect(caption.y + caption.height).toBeGreaterThan(bar.y);
		await page.getByRole('textbox', { name: 'הקלדת המילה' }).fill('תה');
		await expect(counter).toHaveText('1/2');
		await expect(bars).toHaveAttribute('aria-valuenow', '1');
		for (const element of await page
			.locator('header button, header [role="group"], header .compact-progress')
			.all()) {
			const box = (await element.boundingBox())!;
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
		}
		expect(
			await page.evaluate(() => [
				document.documentElement.scrollWidth,
				document.documentElement.scrollHeight
			])
		).toEqual([width, height]);
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});
}

for (const width of [390, 1366]) {
	test(`סבב רציף מציג מונה טקסט ללא מכנה ופס מחזק יחיד ברוחב ${width}`, async ({
		page,
		errorTracker
	}) => {
		await page.setViewportSize({ width, height: 844 });
		await prepareRewardHeaderQA(page, 0);
		await page.goto('/game/qa-session/qa-box?cards=apple');
		const counter = page.getByRole('group', { name: 'מילים שהושלמו' }).locator('bdi');
		await expect(counter).toHaveText('0');
		await expect(page.locator('header').getByRole('progressbar')).toHaveCount(1);
		await page.getByRole('textbox', { name: 'הקלדת המילה' }).fill('תה');
		await expect(counter).toHaveText('1');
		expect(errorTracker.pageErrors).toEqual([]);
		expect(errorTracker.consoleErrors).toEqual([]);
	});
}

for (const [word, width, height] of [
	['חטיף', 1143, 1063],
	['עוגה', 390, 844],
	['אלקטרואנצפלוגרפיה', 320, 568],
	['חטיף', 844, 390]
] as const) {
	for (const display of ['letters', 'hidden', 'word'] as const) {
		test(`מילה רציפה: ${word}, ${display}, ${width}×${height}`, async ({ page, errorTracker }) => {
			await page.setViewportSize({ width, height });
			await prepareSessionQA(page, { word, display, repetitions: 1 });
			await page.goto('/game/qa-session/qa-box?cards=apple');
			const rows = page.locator('.word-row, .word-line');
			await expect(rows).toHaveCount(1);
			await expect.poll(async () => (await rows.first().boundingBox())!.width).toBeGreaterThan(0);
			if (display === 'letters') {
				const cubes = page.locator('.cube');
				await expect(cubes).toHaveCount(Array.from(word).length);
				expect((await cubes.allTextContents()).map((text) => text.trim()).join('')).toBe(word);
			} else if (display === 'word') await expect(rows).toHaveText(word);
			const bounds = (await rows.first().boundingBox())!;
			const overflow = await page
				.locator('.word-rows, .cube')
				.evaluateAll((elements) =>
					elements.some(
						(element) =>
							element.scrollHeight > element.clientHeight + 1 ||
							element.scrollWidth > element.clientWidth + 1
					)
				);
			expect(overflow).toBe(false);
			expect(bounds.x).toBeGreaterThanOrEqual(0);
			expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
			expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
			expect(
				await page.evaluate(() => [
					document.documentElement.scrollWidth,
					document.documentElement.scrollHeight
				])
			).toEqual([width, height]);
			await page.getByRole('textbox', { name: 'הקלדת המילה' }).fill(word);
			await expect(page.locator('[data-phase="completed"]')).toBeVisible();
			expect(errorTracker.pageErrors).toEqual([]);
			expect(errorTracker.consoleErrors).toEqual([]);
		});
	}
}

test('רמז בצינון ופס מחזק יחיד במרכז נכנסים גם בטלפון צר', async ({ page, errorTracker }) => {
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
	const progress = page.locator('header').getByRole('progressbar');
	await expect(progress).toHaveCount(1);
	await expect(progress).toHaveAttribute('aria-label', 'עד המחזק');
	const bar = (await progress.boundingBox())!;
	expect(Math.abs(bar.x + bar.width / 2 - 160)).toBeLessThan(1);
	await expect(page.getByRole('group', { name: 'מילים שהושלמו' }).locator('bdi')).toHaveText('0/2');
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

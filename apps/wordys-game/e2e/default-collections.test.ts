import { test, expect, type Page } from '@playwright/test';
import { defaultCollections, defaultId, defaultShelves } from 'learning-platform/defaults';
import { contentLanguage, deviceText as text, language } from '../src/lib/services/language';
import { openDeviceSettings, picture, recording, savedUrls } from './_helpers/learning';

const base = process.env.WORDYS_TEST_ORIGIN ?? 'http://localhost:4173';
const [food, ...others] = defaultShelves;
const [sweets, fruits] = food.boxes;
const learner = '/v1/workspaces/w/learners/l';

async function type(page: Page, word: string) {
	for (const letter of word)
		await page.getByRole('button', { name: letter, exact: true }).first().click();
}

test('אוספים מוכנים מופיעים בלי הקצאה, נפתחים ללא רשת ונעלמים כשהמורה מסתיר', async ({
	page,
	context
}) => {
	test.setTimeout(60000);
	const errors: string[] = [];
	context.on('page', (child) => child.on('pageerror', (e) => errors.push(e.message)));
	page.on('pageerror', (e) => errors.push(e.message));
	let visible = defaultCollections.map(({ id }) => id);
	let connected = true;
	const downloads: string[] = [];
	const uploads: { content: unknown; events: { type: string }[] }[] = [];
	const image = await picture(page);
	const sound = recording();
	const grant = {
		deviceId: 'd',
		workspaceId: 'w',
		learnerId: 'l',
		nickname: 'sample',
		expiresAt: null
	};
	await context.route(/^https:\/\//, (route) => {
		const url = new URL(route.request().url());
		if (!connected || url.host !== 'static.tzlev.ovh') return route.abort();
		downloads.push(url.pathname);
		const card = url.pathname.includes('/cards/');
		return route.fulfill({
			body: card ? image : sound,
			contentType: card ? 'image/png' : 'audio/vnd.wave',
			headers: { 'access-control-allow-origin': '*' }
		});
	});
	await context.route('**/v1/**', (route) => {
		if (!connected) return route.abort();
		const { pathname } = new URL(route.request().url());
		const success = (value: unknown) => route.fulfill({ json: { ok: true, value } });
		if (pathname === '/v1/pairings')
			return success({
				claimToken: 'sample-claim-credential',
				code: '858510',
				expiresAt: Date.now() + 120000
			});
		if (pathname === '/v1/pairings/claim')
			return success({ ...grant, token: 'simulation-device-credential-00000000' });
		if (pathname === '/v1/device') return success(grant);
		if (pathname === learner + '/content')
			return success(visible.map((id) => ({ id, revision: 1 })));
		if (pathname.endsWith('/events')) {
			const body = route.request().postDataJSON();
			uploads.push(body);
			return success({
				accepted: body.events.length,
				duplicates: 0,
				nextSequence: body.events.at(-1).sequence + 1
			});
		}
		// האוספים המוכנים כלולים במשחק, ולכן אין בקשה נפרדת לתוכן של אף אחד מהם.
		errors.push(pathname);
		return route.abort();
	});

	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(base + '/select');
	await openDeviceSettings(page);
	await page.getByText(text.pair, { exact: true }).click();
	await page.getByText(text.claim, { exact: true }).click();
	await page.getByRole('checkbox', { name: text.tracking }).check();
	await expect(page.locator('[data-offline-ready=true]')).toBeVisible({ timeout: 30000 });
	const files = (await savedUrls(context)).filter((url) => url.startsWith('https://'));
	expect(new Set(files).size).toBe(43 + 112);

	// מסך התלמיד נראה כמו המשחק הרגיל, בלי כפתורי צוות ובלי מצב הורדה.
	await page.goBack();
	await expect(page.getByRole('heading', { name: text.title + ' sample' })).toBeVisible();
	await expect(page.getByText(text.refresh)).toHaveCount(0);
	await expect(page.locator('[data-download], [data-delivery]')).toHaveCount(0);
	for (const shelf of defaultShelves)
		await expect(page.getByRole('link', { name: shelf.name })).toBeVisible();
	await expect(page.locator('[data-assignment]')).toHaveCount(0);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	await page.getByRole('link', { name: food.name }).click();
	await expect(page.locator('[data-default]')).toHaveCount(food.boxes.length);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

	// תרגול ראשון נפתח בלחיצה אחת מתוך העותק השמור, ויציאה חוזרת לאותו מדף.
	downloads.length = 0;
	await page.locator(`[data-default="${fruits.id}"]`).click();
	await expect(page.locator('.image-card img')).toHaveAttribute('src', /^blob:/);
	expect(downloads.filter((path) => path.includes('/cards/'))).toEqual([]);
	await page.getByRole('button', { name: language.exitLabel }).click();
	await expect(page).toHaveURL(new RegExp('/select/' + food.id + '$'));

	// המורה הסתיר אוסף אחד ומדף שלם. התלמיד רואה רק את השאר.
	const concealed = new Set([sweets, ...others[0].boxes].map((box) => defaultId(box.id)));
	visible = visible.filter((id) => !concealed.has(id));
	await openDeviceSettings(page);
	await page.getByText(text.refresh, { exact: true }).click();
	await page.goBack();
	await expect(page.locator('[data-default]')).toHaveCount(food.boxes.length - 1);
	await expect(page.locator(`[data-default="${sweets.id}"]`)).toHaveCount(0);
	// גם בזמן הטעינה, לפני שהצימוד נקרא מהמכשיר, אוסף מוסתר אינו מופיע לרגע.
	await page.addInitScript(() => {
		const seen = new Set<string>();
		Object.assign(window, { seenTitles: seen });
		new MutationObserver(() =>
			document.querySelectorAll('h1, h2').forEach((title) => seen.add(title.textContent!.trim()))
		).observe(document, { childList: true, subtree: true, characterData: true });
	});
	const seen = () =>
		page.evaluate(() => [...(window as unknown as { seenTitles: Set<string> }).seenTitles]);
	await page.goto(base + '/select');
	await expect(page.getByRole('link', { name: others[1].name })).toBeVisible();
	await expect(page.getByRole('link', { name: others[0].name })).toHaveCount(0);
	expect(await seen()).not.toContain(others[0].name);
	await page.goto(base + '/select/' + food.id);
	await expect(page.locator('[data-default]')).toHaveCount(food.boxes.length - 1);
	expect(await seen()).toContain(fruits.name);
	for (const title of [sweets.name, contentLanguage.shelfMissing])
		expect(await seen()).not.toContain(title);
	// המסך המקומי לבחירת כרטיסים אינו מוצג במכשיר מחובר, גם בכתובת ישירה.
	await page.goto(base + `/select/${food.id}/${sweets.id}`);
	await expect(page).toHaveURL(base + '/select');

	// הפעלה קרה ללא רשת: המדפים, התמונות והתרגול זמינים, והדיווח ממתין.
	connected = false;
	await context.setOffline(true);
	uploads.length = 0;
	const cold = await context.newPage();
	await page.close();
	await cold.setViewportSize({ width: 1024, height: 768 });
	await cold.goto(base + '/');
	await cold.getByRole('button', { name: language.startButton, exact: true }).click();
	const shelf = cold.getByRole('link', { name: food.name });
	await expect(shelf.locator('img')).toHaveAttribute('src', /^blob:/);
	await shelf.click();
	await cold.locator(`[data-default="${fruits.id}"]`).click();
	const card = cold.locator('.image-card img');
	await expect(card).toHaveAttribute('src', /^blob:/);
	const word = (await card.getAttribute('alt'))!;
	expect(fruits.cards.map((c) => c.word)).toContain(word);
	await type(cold, word);
	await expect(cold.locator('[data-delivery]')).toContainText(text.pending);
	expect(uploads).toEqual([]);
	connected = true;
	await context.setOffline(false);
	await expect.poll(() => uploads.flatMap((body) => body.events).length).toBeGreaterThan(1);
	for (const body of uploads)
		expect(body.content).toEqual({ id: defaultId(fruits.id), revision: 1 });
	expect(uploads.flatMap((body) => body.events).map((e) => e.type)).toContain('word.completed');

	// הסתרת הכול משאירה הודעה ברורה, בלי חזרה למדפים המקומיים.
	visible = [];
	await cold.goto(base + '/select');
	await expect(cold.getByText(text.empty, { exact: true })).toBeVisible();
	await expect(cold.locator('a[href*="/select/"]')).toHaveCount(0);
	expect(errors).toEqual([]);
});

test('אחסון דפדפן שאינו עונה אינו מסתיר את המדפים במשחק הרגיל', async ({ page }) => {
	await page.addInitScript(() => {
		IDBFactory.prototype.open = () => ({}) as IDBOpenDBRequest;
	});
	await page.goto(base + '/select');
	await expect(page.getByRole('link', { name: food.name })).toBeVisible({ timeout: 15000 });
});

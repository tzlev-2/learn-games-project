import { test, expect } from './_helpers/fixtures';
import { addCardWithImage, getIDBCardImages, TINY_PNG } from './_helpers/admin';

const route = '/admin/shelves/shelf-food/box-sweets';

test.beforeEach(async ({ page }) => {
	await page.route('https://static.wordys-game.tzlev.ovh/cards/**', (response) =>
		response.fulfill({ body: TINY_PNG, contentType: 'image/png' })
	);
});

test('forged image and empty word cannot commit and a failed save retains the form', async ({
	page
}) => {
	await page.goto(route);
	const initial = await page.getByRole('heading', { level: 4 }).count();
	await page.getByLabel('מילה', { exact: true }).fill('image-check');
	await page.locator('#card-image').setInputFiles({
		name: 'forged.png',
		mimeType: 'image/png',
		buffer: Buffer.from('not an image')
	});
	await expect(page.getByRole('alert')).toContainText('לא ניתן לפענח');
	await expect(page.getByRole('button', { name: 'הוסף', exact: true })).toBeDisabled();
	await page
		.locator('#card-image')
		.setInputFiles({ name: 'valid.png', mimeType: 'image/png', buffer: TINY_PNG });
	await expect(page.getByText('תצוגה מקדימה', { exact: true })).toBeVisible();
	await page.getByLabel('מילה', { exact: true }).fill('   ');
	await expect(page.getByRole('button', { name: 'הוסף', exact: true })).toBeDisabled();
	await page.getByLabel('מילה', { exact: true }).fill('save-fails');
	await page.evaluate(() => {
		const original = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key, value) {
			if (key === 'wordys_shelves') throw new DOMException('quota', 'QuotaExceededError');
			original.call(this, key, value);
		};
	});
	await page.getByRole('button', { name: 'הוסף', exact: true }).click();
	await expect(page.getByRole('alert')).toContainText('השמירה נכשלה');
	await expect(page.getByLabel('מילה', { exact: true })).toHaveValue('save-fails');
	await expect(page.getByRole('heading', { level: 4 })).toHaveCount(initial);
	expect(await getIDBCardImages(page)).toEqual([]);
});

test('CDN word edits work without a file and no unused audio selector is offered', async ({
	page
}) => {
	await page.goto(route);
	await expect(page.getByLabel('מילה', { exact: true })).toBeEnabled();
	const card = page
		.getByRole('article')
		.filter({ has: page.getByRole('heading', { level: 4, name: 'שוקולד', exact: true }) });
	await card.getByRole('button', { name: 'ערוך כרטיס', exact: true }).click();
	await page.getByLabel('מילה', { exact: true }).fill('שוקולד חדש');
	await expect(page.getByRole('button', { name: 'עדכן', exact: true })).toBeEnabled();
	await page.getByRole('button', { name: 'עדכן', exact: true }).click();
	await expect(
		page.getByRole('heading', { level: 4, name: 'שוקולד חדש', exact: true })
	).toBeVisible();
	await expect(page.getByRole('combobox')).toHaveCount(0);
	await page.reload();
	await expect(
		page.getByRole('heading', { level: 4, name: 'שוקולד חדש', exact: true })
	).toBeVisible();
});

test('preview URLs are released on cancel and leaving the editor', async ({ page }) => {
	await page.goto(route);
	await page.getByLabel('מילה', { exact: true }).fill('draft');
	await page
		.locator('#card-image')
		.setInputFiles({ name: 'valid.png', mimeType: 'image/png', buffer: TINY_PNG });
	const preview = page.getByAltText('תצוגה מקדימה', { exact: true });
	await expect(preview).toBeVisible();
	const firstUrl = await preview.getAttribute('src');
	await page.getByRole('button', { name: 'ביטול', exact: true }).click();
	expect(
		await page.evaluate(async (url) => {
			try {
				await fetch(url!);
				return true;
			} catch {
				return false;
			}
		}, firstUrl)
	).toBe(false);
	await page
		.locator('#card-image')
		.setInputFiles({ name: 'valid.png', mimeType: 'image/png', buffer: TINY_PNG });
	await expect(preview).toBeVisible();
	const secondUrl = await preview.getAttribute('src');
	await page.getByRole('link', { name: 'חזרה', exact: true }).click();
	await expect(page).toHaveURL(/\/admin\/shelves\/shelf-food$/);
	await expect(page.locator('#card-image')).toHaveCount(0);
	expect(
		await page.evaluate(async (url) => {
			try {
				await fetch(url!);
				return true;
			} catch {
				return false;
			}
		}, secondUrl)
	).toBe(false);
});

test('explicit empty selection survives reload and corrupt selection is not overwritten', async ({
	page
}) => {
	const key = 'wordys_selection_shelf-food_box-sweets';
	await page.goto('/select/shelf-food/box-sweets');
	await page.getByRole('button', { name: 'נקה בחירה', exact: true }).click();
	await page.reload();
	await expect(page.getByRole('button', { name: /התחל משחק/ })).toBeDisabled();
	expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
		JSON.stringify({ schemaVersion: 1, ids: [] })
	);
	await page.evaluate((key) => localStorage.setItem(key, '{broken'), key);
	await page.reload();
	await expect(page.getByRole('alert')).toContainText('הבחירה השמורה אינה תקינה');
	expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('{broken');
	await expect(page.getByRole('button', { name: /התחל משחק/ })).toBeDisabled();
});

test('missing images remain selected without becoming an unrelated object or a practice target', async ({
	page
}) => {
	await page.goto('/select/shelf-objects/box-kitchenware');
	const plate = page.getByRole('button').filter({ hasText: 'צלחת' });
	await expect(plate).toContainText('אין תמונה לכרטיס');
	await page.getByRole('button', { name: 'נקה בחירה', exact: true }).click();
	await plate.click();
	await expect(plate).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: /התחל משחק/ })).toBeDisabled();
	expect(await page.locator('img[src*="placeholder_temp"]').count()).toBe(0);
});

test('return target is preserved through shelf and box links', async ({ page }) => {
	const returnUrl = '/game/shelf-food/box-sweets?cards=chocolate';
	await page.goto(`/admin/shelves?${new URLSearchParams({ returnUrl })}`);
	await page.getByRole('link', { name: 'פתח מדף' }).first().click();
	expect(new URL(page.url()).searchParams.get('returnUrl')).toBe(returnUrl);
	await page.getByRole('link', { name: 'פתח קופסה' }).first().click();
	expect(new URL(page.url()).searchParams.get('returnUrl')).toBe(returnUrl);
	await page.getByRole('link', { name: 'חזרה', exact: true }).click();
	expect(new URL(page.url()).searchParams.get('returnUrl')).toBe(returnUrl);
});

test('a saved custom image can still be selected after empty selection reload', async ({
	page
}) => {
	await page.goto(route);
	await addCardWithImage(page, 'custom card');
	await page.goto('/select/shelf-food/box-sweets');
	await page.getByRole('button', { name: 'נקה בחירה', exact: true }).click();
	await page.reload();
	await page.getByAltText('custom card', { exact: true }).click();
	await expect(page.getByRole('button', { name: /התחל משחק/ })).toBeEnabled();
});

test('a delayed decode from file A cannot replace file B or show an obsolete validation error', async ({
	page
}) => {
	await page.goto(route);
	await expect(page.getByLabel('מילה', { exact: true })).toBeEnabled();
	await page.evaluate(() => {
		const NativeImage = window.Image;
		let first = true;
		window.Image = class extends NativeImage {
			set src(value: string) {
				if (first && value.startsWith('blob:')) {
					first = false;
					setTimeout(() => {
						super.src = value;
					}, 150);
				} else super.src = value;
			}
			get src() {
				return super.src;
			}
		};
	});
	await page.getByLabel('מילה', { exact: true }).fill('newer file');
	await page
		.locator('#card-image')
		.setInputFiles({ name: 'A.png', mimeType: 'image/png', buffer: Buffer.from('invalid A') });
	await page
		.locator('#card-image')
		.setInputFiles({ name: 'B.png', mimeType: 'image/png', buffer: TINY_PNG });
	await expect(page.getByAltText('תצוגה מקדימה', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'הוסף', exact: true }).click();
	await expect(
		page.getByRole('heading', { level: 4, name: 'newer file', exact: true })
	).toBeVisible();
	expect((await getIDBCardImages(page)).map((record) => record.size)).toEqual([TINY_PNG.length]);
	await expect(page.getByRole('alert')).toHaveCount(0);
});

test('cover deletion repairs references and cancelling an edit preserves the borrowed saved URL', async ({
	page
}) => {
	await page.addInitScript(() => {
		if (!sessionStorage.getItem('covers-fixture')) {
			localStorage.setItem(
				'wordys_shelves',
				JSON.stringify([{ id: 's', name: 'Shelf', boxes: [{ id: 'b', name: 'Box', cards: [] }] }])
			);
			sessionStorage.setItem('covers-fixture', 'ready');
		}
	});
	await page.goto('/admin/shelves/s/b');
	await addCardWithImage(page, 'cover card');
	const card = page
		.getByRole('article')
		.filter({ has: page.getByRole('heading', { level: 4, name: 'cover card', exact: true }) });
	const borrowed = await card.locator('img').getAttribute('src');
	await card.getByRole('button', { name: 'ערוך כרטיס', exact: true }).click();
	await page.getByRole('button', { name: 'ביטול', exact: true }).click();
	expect(await page.evaluate(async (url) => (await fetch(url!)).ok, borrowed)).toBe(true);
	await card.getByRole('button', { name: 'הגדר כתמונת כיסוי לקופסה', exact: true }).click();
	await expect(
		card.getByRole('button', { name: 'בטל תמונת כיסוי לקופסה', exact: true })
	).toHaveAttribute('aria-pressed', 'true');
	page.once('dialog', (dialog) => dialog.accept());
	await card.getByRole('button', { name: 'מחק כרטיס', exact: true }).click();
	await expect(card).toHaveCount(0);
	expect(await page.evaluate(() => localStorage.getItem('wordys_shelves'))).not.toContain(
		'coverCardId'
	);
	await page.reload();
	await expect(page.getByRole('heading', { level: 4 })).toHaveCount(0);
	await page.getByRole('link', { name: 'חזרה', exact: true }).click();
	await expect(page).toHaveURL(/\/admin\/shelves\/s$/);
	await page.getByRole('button', { name: 'הגדר כתמונת כיסוי למדף', exact: true }).click();
	await expect(
		page.getByRole('button', { name: 'בטל תמונת כיסוי למדף', exact: true })
	).toHaveAttribute('aria-pressed', 'true');
	page.once('dialog', (dialog) => dialog.accept());
	await page.getByRole('button', { name: 'מחק קופסה', exact: true }).click();
	await expect(page.getByText('אין עדיין קופסאות במדף זה.', { exact: true })).toBeVisible();
	expect(await page.evaluate(() => localStorage.getItem('wordys_shelves'))).not.toContain(
		'coverBoxId'
	);
});

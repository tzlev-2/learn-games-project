import { test, expect, type Page } from '@playwright/test';
import { TINY_PNG } from './_helpers/admin';
import { contentLanguage, deviceText as text, language } from '../src/lib/services/language';

const base = process.env.WORDYS_TEST_ORIGIN ?? 'http://localhost:4173';

async function unlock(page: Page) {
	const gear = page.getByRole('button', { name: language.settingsLabel, exact: true });
	await gear.click();
	await page.waitForTimeout(950);
	await gear.dblclick();
	await expect(page.locator('[data-device-settings]')).toBeVisible();
}

// קובץ WAV קצר של שקט לבדיקת פענוח מקומי.
function recording() {
	const file = Buffer.alloc(844, 128);
	file.write('RIFF');
	file.writeUInt32LE(file.length - 8, 4);
	file.write('WAVEfmt ', 8);
	file.writeUInt32LE(16, 16);
	file.writeUInt16LE(1, 20);
	file.writeUInt16LE(1, 22);
	file.writeUInt32LE(8000, 24);
	file.writeUInt32LE(8000, 28);
	file.writeUInt16LE(1, 32);
	file.writeUInt16LE(8, 34);
	file.write('data', 36);
	file.writeUInt32LE(file.length - 44, 40);
	return file;
}

test('צימוד, תרגול ללא רשת, מסירה חוזרת וביטול', async ({ page, context }) => {
	test.setTimeout(60000);
	const errors: string[] = [];
	context.on('page', (child) => child.on('pageerror', (e) => errors.push(e.message)));
	page.on('pageerror', (e) => errors.push(e.message));
	const token = 'simulation-device-credential-00000000';
	const grant = {
		deviceId: 'd',
		workspaceId: 'w',
		learnerId: 'l',
		nickname: 'sample',
		expiresAt: Date.now() + 120000
	};
	let approved = false;
	let revoked = false;
	let revision = 2;
	let duplicate = false;
	let connected = true;
	const uploads: string[] = [];
	const requested: string[] = [];
	const imageBytes = Buffer.from(
		await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]),
		'base64'
	);
	let broken = true;
	const expected = '/v1/workspaces/w/learners/l';
	await context.addCookies([{ name: 'teacher', value: 'synthetic', url: base }]);
	await context.route(/^https:\/\//, (route) => route.abort());
	await context.route('**/v1/**', async (route) => {
		const req = route.request();
		const path = new URL(req.url()).pathname;
		const url = new URL(req.url());
		const success = (value: unknown) => route.fulfill({ json: { ok: true, value } });
		expect(await req.headerValue('cookie')).toBeNull();
		if (!connected) return route.abort();
		if (path.startsWith('/v1/pairings')) {
			expect(await req.headerValue('authorization')).toBeNull();
			if (path === '/v1/pairings')
				return success({
					claimToken: 'sample-claim-credential',
					code: '858510',
					expiresAt: grant.expiresAt
				});
			expect(req.postDataJSON()).toEqual({ claimToken: 'sample-claim-credential' });
			if (!approved) return route.fulfill({ status: 409, json: { ok: false, reason: 'pending' } });
			return success({ ...grant, token });
		}
		expect(await req.headerValue('authorization')).toBe('Bearer ' + token);
		if (revoked) return route.fulfill({ status: 401, json: { ok: false, reason: 'unauthorized' } });
		if (path === '/v1/device') return success(grant);
		if (path === expected + '/content') return success([{ id: 'set', revision }]);
		if (path === expected + '/content/set') {
			expect(url.searchParams.get('revision')).toBe(String(revision));
			const image = { provider: 'private', key: 'img', version: 'v2' };
			const audio = { ...image, key: 'sound' };
			return success({
				schemaVersion: 1,
				revision,
				title: 'Words',
				items: [
					{
						id: 'apple',
						type: 'word',
						text: 'מים',
						vocalizedText: 'מַיִם',
						spokenText: 'מַיִם',
						image,
						audio
					}
				]
			});
		}
		if (path.startsWith(expected + '/media/')) {
			expect(url.searchParams.get('contentId')).toBe('set');
			expect(url.searchParams.get('revision')).toBe(String(revision));
			requested.push(path);
			if (path.endsWith('/img/v2'))
				return route.fulfill({
					contentType: 'image/png',
					body: broken ? TINY_PNG.subarray(0, 8) : imageBytes
				});
			return route.fulfill({ contentType: 'audio/wav', body: recording() });
		}
		if (path.startsWith(expected + '/sessions/') && path.endsWith('/events')) {
			uploads.push(req.postData()!);
			if (!duplicate) {
				duplicate = true;
				return route.abort();
			}
			const { events, content } = req.postDataJSON();
			expect(content).toEqual({ id: 'set', revision: 2 });
			const replay = uploads.length === 2;
			return success({
				accepted: replay ? 0 : events.length,
				duplicates: replay ? events.length : 0,
				nextSequence: events.at(-1).sequence + 1
			});
		}
		errors.push(path);
		return route.abort();
	});
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto(base + '/select');
	await unlock(page);
	await page.getByText(text.pair, { exact: true }).click();
	await expect(page.locator('[data-pair-code]')).toHaveText('858510');
	await page.getByText(text.claim, { exact: true }).click();
	await expect(page.getByText(text.error.waiting)).toBeVisible();
	approved = true;
	await page.getByText(text.claim, { exact: true }).click();
	const toggle = page.getByRole('checkbox', { name: text.tracking });
	await expect(toggle).not.toBeChecked();
	await page.goBack();
	await expect(page.locator('[data-download=failed]')).toBeVisible();
	await expect(page.locator('[data-assignment]')).toHaveCount(0);
	broken = false;
	requested.length = 0;
	await page.getByText(text.refresh).click();
	await expect(page.locator('[data-offline-ready=true]')).toBeVisible({ timeout: 15000 });
	expect(requested).toEqual([expected + '/media/img/v2', expected + '/media/sound/v2']);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	await expect(toggle).toHaveCount(0);
	await page.locator('[data-assignment]').click();
	await expect(page.locator('#wordDisplayContainer')).toHaveText('מַיִם');
	await page.getByRole('textbox').fill('ט');
	await page.getByRole('button', { name: language.exitLabel }).click();
	await unlock(page);
	await toggle.check();
	await expect(page.getByText(text.sent)).toBeVisible();
	expect(uploads).toHaveLength(0);
	const storage = await page.evaluate(async () =>
		(
			await Promise.all(
				(await caches.keys()).map(async (key) =>
					(await (await caches.open(key)).keys()).map((request) => request.url)
				)
			)
		).flat()
	);
	expect(storage.some((url) => url.includes('/v1/'))).toBe(false);
	expect(storage.some((url) => url.includes('/_app/'))).toBe(true);
	connected = false;
	await context.setOffline(true);
	const cold = await context.newPage();
	await page.close();
	await cold.setViewportSize({ width: 1024, height: 768 });
	await cold.goto(base + '/');
	await cold.getByRole('button', { name: language.startButton, exact: true }).click();
	await cold.locator('[data-assignment]').click();
	await expect(cold.locator('.image-card img')).toHaveAttribute('src', /^blob:/);
	await expect(cold.locator('#wordDisplayContainer')).toHaveText('מַיִם');
	expect(await cold.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	const input = cold.getByRole('textbox');
	await input.fill('ט');
	await input.fill('');
	await input.fill('מים');
	await expect(cold.locator('[data-delivery]')).toContainText(text.pending);
	await expect(cold.locator('[data-delivery]')).not.toContainText(text.saving);
	const active = await context.newPage();
	await cold.close();
	await active.goto(base + '/');
	await active.getByRole('button', { name: language.startButton, exact: true }).click();
	await expect(active.locator('[data-delivery]')).toContainText(text.pending);
	revision++;
	connected = true;
	await context.setOffline(false);
	await expect.poll(() => uploads.length).toBe(1);
	await expect(active.locator('[data-download=ready]')).toBeVisible();
	await active.getByText(text.refresh).click();
	await expect(active.locator('[data-delivery]')).toHaveText(text.sent);
	expect(uploads[0]).toBe(uploads[1]);
	const events = uploads.slice(1).flatMap((body) => JSON.parse(body).events);
	expect(events.map((e) => e.sequence)).toEqual(events.map((_, i) => i + 1));
	expect(events.map((e) => e.type)).toContain('word.error');
	expect(events.map((e) => e.type)).toContain('word.completed');
	await expect(active.locator('[data-assignment]')).toContainText(text.version + ' 3');
	revoked = true;
	await active.getByText(text.refresh).click();
	await expect(active.getByText(text.error.revoked)).toBeVisible();
	await expect(active.locator('[data-assignment]')).toHaveCount(0);
	await active.reload();
	await expect(active.getByRole('heading', { name: contentLanguage.chooseShelf })).toBeVisible();
	await expect(active.locator('[data-assignment]')).toHaveCount(0);
	expect(errors).toEqual([]);
});

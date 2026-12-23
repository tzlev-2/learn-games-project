import { expect, type BrowserContext, type Page } from '@playwright/test';
import { language } from '../../src/lib/services/language';

/** שער הצוות על גלגל השיניים: לחיצה, המתנה ולחיצה כפולה. */
export async function openDeviceSettings(page: Page) {
	const gear = page.getByRole('button', { name: language.settingsLabel, exact: true });
	await gear.click();
	await page.waitForTimeout(950);
	await gear.dblclick();
	await expect(page.locator('[data-device-settings]')).toBeVisible();
}

/** קובץ WAV קצר של שקט לבדיקת פענוח מקומי. */
export function recording() {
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

export async function picture(page: Page) {
	return Buffer.from(
		await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1]),
		'base64'
	);
}

/** כתובות הקבצים שהמשחק שמר בעצמו במכשיר. */
export function savedUrls(context: BrowserContext) {
	return context.pages()[0].evaluate(async () => {
		const stores = await Promise.all((await caches.keys()).map((key) => caches.open(key)));
		const files = await Promise.all(stores.map((store) => store.keys()));
		return files.flat().map((request) => request.url);
	});
}

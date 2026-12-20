// מסד זמני בדפדפן מבודד. הממשק מוגש מתוך תוצרי הבנייה ללא שרת וללא רשת.
import { chromium } from 'playwright';
import { t } from '../src/language.ts';
import assert from 'node:assert/strict';

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
try {
	const p = await b.newPage();
	p.setDefaultTimeout(7500);
	const errors = [];
	p.on('pageerror', (e) => errors.push(e.message));
	const root = new URL('../demo/dist/', import.meta.url);
	await p.route('http://127.0.0.1:49034/**', async (r) => {
		const file = new URL(r.request().url()).pathname.slice(1) || 'index.html';
		if (file === 'favicon.ico') return r.abort();
		await r.fulfill({ path: new URL(file, root).pathname });
	});
	await p.goto('http://127.0.0.1:49034');
	await p.locator('details summary').first().waitFor();
	await p.locator('summary span').first().waitFor();
	const db = async (data) =>
		p.evaluate(
			async (data) =>
				new Promise((res, rej) => {
					const req = indexedDB.open('keyval-store');
					req.onerror = () => rej(req.error);
					req.onsuccess = () => {
						const db = req.result;
						const tx = db.transaction('keyval', 'readwrite');
						const store = tx.objectStore('keyval');
						const key = JSON.stringify(['learning-v1', 'salad', 'recipe', 'demo']);
						const op = data ? store.put(data, key) : store.get(key);
						tx.oncomplete = () => {
							db.close();
							res(op.result);
						};
						tx.onerror = rej;
					};
				}),
			data,
		);
	const v1 = {
		enabled: true,
		questions: [
			{
				id: 'q',
				session: 's',
				target: { id: 'a', display: 'a' },
				at: 50,
				board: [],
				voice: true,
				choices: [{ id: 'a', display: 'a' }],
			},
		],
	};
	for (const h of [
		v1,
		{
			...v1,
			questions: [{ ...v1.questions[0], expectedNotes: [{ pitch: 60, startMs: 0, durationMs: 120 }] }],
		},
		{
			...v1,
			thresholds: { accuracy: 80 },
			events: [{ session: 's', id: '1', at: 10, type: 'task.action', data: { action: 'wash' } }],
		},
	]) {
		await db(h);
		await p.reload();
		await p.locator('summary').first().click();
		await p.getByText(t.pause).first().waitFor();
		assert.deepEqual(await db(), { ...h, schemaVersion: 4 });
	}
	for (const bad of [
		{ ...v1, schemaVersion: 5 },
		{ ...v1, events: [{ id: 'e', session: 's', type: 'task.action', at: 4, data: { action: 'bad' } }] },
	]) {
		await db(bad);
		await p.reload();
		const warning = await p.locator('[role=alert]').first().innerText();
		assert.ok(warning.includes(bad.schemaVersion ? t.future : t.invalid));
		await p.locator('summary').first().click();
		assert.equal(await p.locator('details button').count(), 0);
		assert.deepEqual(await db(), bad);
	}
	assert.deepEqual(errors, []);
} finally {
	await b.close();
}

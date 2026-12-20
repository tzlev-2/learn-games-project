import { expect, it } from 'bun:test';
import { get } from 'svelte/store';
import { answers } from 'learning-evaluators';
import { createLearningTracker } from '../src/tracker';
import { accessHistory, memoryStorage } from '../src/storage';

const legacy = { enabled: true, questions: [] };
const fresh = { ...legacy, schemaVersion: 4 };
const future = { ...legacy, schemaVersion: 500 };
it('does not persist empty defaults, upgrades on read exactly once and keeps the original key', async () => {
	const db = memoryStorage();
	await db.update('old', () => legacy);
	let writes = 0;
	const storage = {
		...db,
		update: async (...args: Parameters<typeof db.update>) => {
			writes++;
			await db.update(...args);
		},
	};
	for (const key of ['new', 'old', 'old']) await accessHistory(storage, key, answers.accepts);
	expect(writes).toBe(1);
	expect(await db.read('new')).toBeUndefined();
	expect(await db.read('old')).toEqual(fresh);
});
it('uses the authoritative value inside the transaction even when the initial read was stale', async () => {
	const db = memoryStorage();
	const storage = { ...db, read: async () => legacy };
	await db.update('k', () => ({ ...fresh, adaptive: true }));
	await accessHistory(storage, 'k', answers.accepts, (h) => ({ ...h, enabled: false }));
	expect(await db.read('k')).toEqual({ ...fresh, adaptive: true, enabled: false });
	await db.update('k', () => future);
	expect(await accessHistory(storage, 'k', answers.accepts)).toEqual({ ok: false, reason: 'future' });
	expect(await db.read('k')).toEqual(future);
});
it('blocks reads, writes and deletion on unsupported, damaged or malformed event histories', async () => {
	for (const raw of [
		future,
		{ ...legacy, questions: null },
		{ ...legacy, events: [{ type: 'question.attempt', data: {}, id: 'e', session: 's', at: 1 }] },
	]) {
		const storage = memoryStorage();
		await storage.update('old', () => raw);
		const tracker = createLearningTracker({
			gameId: 'test',
			skillId: 'test',
			learner: () => ({ id: '1', name: 'test' }),
			storageKey: () => 'old',
			storage,
		});
		await tracker.load();
		await tracker.setTracking(false);
		await tracker.clear();
		expect(get(tracker).failure).toBe(raw === future ? 'future' : 'invalid');
		expect(await storage.read('old')).toEqual(raw);
	}
});
it('never publishes a failed write and retries the original record', async () => {
	const db = memoryStorage();
	await db.update('k', () => legacy);
	const storage = {
		...db,
		update: async (key: string, fn: (x: unknown) => unknown) => {
			fn(await db.read(key));
			throw Error('quota');
		},
	};
	expect(await accessHistory(storage, 'k', answers.accepts)).toEqual({ ok: false, reason: 'storage' });
	expect(await db.read('k')).toEqual(legacy);
	expect(await accessHistory(db, 'k', answers.accepts)).toEqual({ ok: true, history: fresh });
});

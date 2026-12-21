import { createImageStorage, IMAGES_STORE } from '../content/image-storage';
import { createContentPersistence } from '../content/persistence';
import { loadSelection, saveSelection } from '../content/selection-storage';
import { decodeSelection } from '../content/selection';
import { createWordysSettings } from '../stores/settings-storage';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ok, type Result } from 'learn-booster-kit';
import {
	createBrowserContentStorage,
	IMAGES_DB,
	type ContentSnapshot,
	type ContentStorage
} from './content-storage';
import {
	archiveSnapshot,
	createContentTransferService,
	snapshotArchive
} from './content-transfer-service';
import { parseContentArchive, type ContentError } from './content-transfer';

const date = '2026-12-01T06:00:00.000Z';
const tinyPng =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const content = {
	schemaVersion: 1,
	exportedAt: date,
	wordys_shelves: [
		{
			id: 's',
			name: 'Custom',
			color: '#123456',
			coverBoxId: 'b',
			boxes: [{ id: 'b', name: 'Box', coverCardId: 'c', cards: [{ id: 'c', word: 'Custom word' }] }]
		}
	],
	selections: { wordys_selection_s_b: ['c'] },
	images: [{ id: 'c', mimeType: 'image/png', savedAt: 12345, base64: tinyPng }]
};

function value<T>(result: Result<T, ContentError>): T {
	if (result.isErr()) throw new Error(JSON.stringify(result.error));
	return result.value;
}
let storage: ContentStorage;
let initial: ContentSnapshot;

beforeEach(async () => {
	storage = createBrowserContentStorage(localStorage, indexedDB);
	const previous = value(await storage.read());
	initial = snapshotArchive(value(parseContentArchive(JSON.stringify(content))));
	value(await storage.replace(initial, previous));
	localStorage.setItem('content-test-unrelated', 'keep');
});

afterEach(async () => {
	vi.restoreAllMocks();
	const previous = value(await storage.read());
	value(await storage.replace({ local: {}, images: [] }, previous));
	localStorage.removeItem('content-test-unrelated');
	await new Promise<void>((resolve, reject) => {
		const request = indexedDB.deleteDatabase(IMAGES_DB);
		request.onsuccess = () => resolve();
		request.onerror = () => reject(request.error);
	});
});

describe('Native browser IndexedDB and localStorage content replacement', () => {
	it('exports, clears and restores original image bytes, metadata and selections using native storage', async () => {
		const files: string[] = [];
		const service = createContentTransferService(
			storage,
			async (json) => {
				files.push(json);
				return ok(undefined);
			},
			() => date
		);
		expect((await service.exportContent()).isOk()).toBe(true);
		expect(value(parseContentArchive(files[0]))).toEqual(content);
		value(
			await storage.replace(
				{ local: { wordys_shelves: '[]' }, images: [] },
				value(await storage.read())
			)
		);
		expect(value(await storage.read()).images).toEqual([]);
		expect((await service.importContent(files[0], true)).isOk()).toBe(true);
		expect(value(await archiveSnapshot(value(await storage.read()), date))).toEqual(content);
		expect(value(parseContentArchive(files[1])).wordys_shelves).toEqual([]);
		expect(localStorage.getItem('content-test-unrelated')).toBe('keep');
	});

	it('aborts native image writes and restores exact local values after a partial localStorage failure', async () => {
		const original = Storage.prototype.setItem;
		let failed = false;
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
			this: Storage,
			key,
			contents
		) {
			if (key === 'wordys_selection_new' && !failed) {
				failed = true;
				throw new DOMException('quota', 'QuotaExceededError');
			}
			original.call(this, key, contents);
		});
		const next = { local: { wordys_shelves: '[]', wordys_selection_new: '[]' }, images: [] };
		expect((await storage.replace(next, value(await storage.read())))._unsafeUnwrapErr().kind).toBe(
			'write'
		);
		expect(value(await archiveSnapshot(value(await storage.read()), date))).toEqual(content);
		expect(localStorage.getItem('wordys_selection_new')).toBeNull();
	});

	it('rolls localStorage back if IndexedDB aborts after the local values have been written', async () => {
		let writeTransaction: IDBTransaction | undefined;
		const originalTransaction = IDBDatabase.prototype.transaction;
		vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
			this: IDBDatabase,
			names,
			mode,
			options
		) {
			const tx = originalTransaction.call(this, names, mode, options);
			if (mode === 'readwrite') writeTransaction = tx;
			return tx;
		});
		const originalSet = Storage.prototype.setItem;
		let aborted = false;
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
			this: Storage,
			key,
			contents
		) {
			originalSet.call(this, key, contents);
			if (key === 'wordys_shelves' && !aborted) {
				aborted = true;
				writeTransaction!.abort();
			}
		});
		expect(
			(
				await storage.replace(
					{ local: { wordys_shelves: '[]' }, images: [] },
					value(await storage.read())
				)
			).isErr()
		).toBe(true);
		expect(value(await archiveSnapshot(value(await storage.read()), date))).toEqual(content);
	});

	it('does not overwrite a concurrent local edit that happened after the backup snapshot', async () => {
		const before = value(await storage.read());
		localStorage.setItem('wordys_selection_s_b', '[]');
		expect(
			(
				await storage.replace({ local: { wordys_shelves: '[]' }, images: [] }, before)
			)._unsafeUnwrapErr().kind
		).toBe('changed');
		expect(localStorage.getItem('wordys_selection_s_b')).toBe('[]');
		expect(value(await storage.read()).images[0].blob.size).toBe(initial.images[0].blob.size);
	});
});

describe('מיגרציה בגבול הדפדפן', () => {
	it('טוען מדפים ובחירה בלי גרסה, כותב בגרסה נוכחית רק אחרי עריכה וקורא מחדש', async () => {
		const key = 'wordys_selection_s_b';
		const raw = JSON.stringify(content.wordys_shelves);
		const selection = '["gone","c","gone"]';
		localStorage.setItem('wordys_shelves', raw);
		localStorage.setItem(key, selection);
		const port = () => localStorage;
		const shelves = createContentPersistence(port, []);
		const current = shelves.load()._unsafeUnwrap();
		const box = current.shelves[0].boxes[0];
		const saved = loadSelection(port, key)._unsafeUnwrap();
		expect(decodeSelection(saved, box)._unsafeUnwrap()).toMatchObject({
			ids: ['c'],
			missingIds: ['gone']
		});
		const snapshot = value(await storage.read());
		expect(value(await archiveSnapshot(snapshot, date)).selections[key]).toEqual([
			'gone',
			'c',
			'gone'
		]);
		expect(localStorage.getItem('wordys_shelves')).toBe(raw);
		expect(localStorage.getItem(key)).toBe(selection);
		expect(shelves.commit(current.shelves, current).isOk()).toBe(true);
		const next = saveSelection(port, key, [], saved)._unsafeUnwrap();
		expect(JSON.parse(next)).toEqual({ schemaVersion: 1, ids: [] });
		expect(decodeSelection(next, box)._unsafeUnwrap().ids).toEqual([]);
		expect(JSON.parse(localStorage.getItem('wordys_shelves')!)).toEqual({
			schemaVersion: 1,
			shelves: content.wordys_shelves
		});
		expect(createContentPersistence(port, []).load()._unsafeUnwrap().shelves).toEqual(
			content.wordys_shelves
		);
		expect(saveSelection(port, key, ['c'], saved)._unsafeUnwrapErr().kind).toBe('conflict');
		expect(localStorage.getItem(key)).toBe(next);
	});

	it('קורא רשימה שטוחה רק בהיעדר מדפים ושומר כרטיסים ומטא־נתונים', async () => {
		const cards = [{ id: 'one', word: 'word', imageUrl: 'legacy', note: 'keep' }];
		const raw = JSON.stringify(cards);
		localStorage.removeItem('wordys_shelves');
		localStorage.setItem('wordys_words', raw);
		try {
			const store = createContentPersistence(() => localStorage, []);
			const snapshot = store.load()._unsafeUnwrap();
			expect(snapshot.shelves[0].boxes[0].cards).toEqual(cards);
			expect(
				value(await archiveSnapshot(value(await storage.read()), date)).wordys_shelves
			).toEqual(snapshot.shelves);
			localStorage.setItem('wordys_words', '[]');
			expect(store.commit([], snapshot)._unsafeUnwrapErr().kind).toBe('conflict');
			localStorage.setItem('wordys_words', raw);
			expect(store.commit([], snapshot).isOk()).toBe(true);
			expect(store.load()._unsafeUnwrap().shelves).toEqual([]);
			expect(localStorage.getItem('wordys_words')).toBe(raw);
		} finally {
			localStorage.removeItem('wordys_words');
		}
	});

	it.each(['{"schemaVersion":2,"ids":[]}', '{"ids":[]}', '[4]', 'null', '{'])(
		'חוסם החלפה ומחיקה של בחירה לא נתמכת %s',
		async (raw) => {
			const key = 'wordys_selection_s_b';
			const previous = value(await storage.read());
			localStorage.setItem(key, raw);
			try {
				expect(loadSelection(() => localStorage, key).isErr()).toBe(true);
				expect(saveSelection(() => localStorage, key, [], raw).isErr()).toBe(true);
				expect((await storage.read()).isErr()).toBe(true);
				expect((await storage.replace({ local: {}, images: [] }, previous)).isErr()).toBe(true);
				expect(localStorage.getItem(key)).toBe(raw);
			} finally {
				localStorage.setItem(key, previous.local[key]);
			}
		}
	);

	it.each(['{"schemaVersion":6,"showWord":true}', '{"hintDuration":-1}', '{'])(
		'אינו יוצר פרופילים מעל הגדרות פגומות %s',
		(raw) => {
			localStorage.setItem('wordys-settings', raw);
			try {
				const before = localStorage.getItem('learn-booster-profiles:v1');
				const handle = createWordysSettings();
				expect(handle.failure).toBeDefined();
				expect(handle.set({ boosterEnabled: true }, 'general').isErr()).toBe(true);
				expect(localStorage.getItem('wordys-settings')).toBe(raw);
				expect(localStorage.getItem('learn-booster-profiles:v1')).toBe(before);
			} finally {
				localStorage.removeItem('wordys-settings');
			}
		}
	);

	it('משמר בתים וזמן שמירה במעבר מתמונה ישנה ומגן על רשומות עתידיות בעסקה', async () => {
		const images = createImageStorage(
			() => indexedDB,
			() => 456
		);
		const db = (await images.open())._unsafeUnwrap();
		const put = (input: unknown) =>
			new Promise<void>((resolve, reject) => {
				const tx = db.transaction(IMAGES_STORE, 'readwrite');
				tx.objectStore(IMAGES_STORE).put(input);
				tx.oncomplete = () => resolve();
				tx.onabort = () => reject(tx.error);
			});
		const get = () =>
			new Promise<unknown>((resolve, reject) => {
				const tx = db.transaction(IMAGES_STORE, 'readonly');
				const request = tx.objectStore(IMAGES_STORE).get('c');
				tx.oncomplete = () => resolve(request.result);
				tx.onabort = () => reject(tx.error);
			});
		const blob = initial.images[0].blob;
		const legacy = { id: 'c', blob, savedAt: 12345 };
		try {
			await put(legacy);
			expect(db.version).toBe(1);
			expect((await images.load('c'))._unsafeUnwrap()?.size).toBe(blob.size);
			const snapshot = value(await storage.read());
			expect(snapshot.images[0]).toMatchObject({ schemaVersion: 1, savedAt: 12345 });
			expect(value(await archiveSnapshot(snapshot, date))).toEqual(content);
			expect(await get()).not.toHaveProperty('schemaVersion');
			expect((await storage.replace(snapshot, snapshot)).isOk()).toBe(true);
			expect(await get()).toMatchObject({ schemaVersion: 1, savedAt: 12345 });
			expect((await images.save('c', blob)).isOk()).toBe(true);
			expect(await get()).toMatchObject({ schemaVersion: 1, savedAt: 456 });
			const valid = value(await storage.read());
			for (const record of [
				{ ...legacy, savedAt: 456, schemaVersion: 9 },
				{ ...legacy, blob: 'bad' },
				{ ...legacy, savedAt: -1 },
				{ ...legacy, schemaVersion: 0 }
			]) {
				await put(record);
				expect((await images.load('c')).isErr()).toBe(true);
				expect((await images.save('c', blob)).isErr()).toBe(true);
				expect((await images.remove('c')).isErr()).toBe(true);
				expect(
					(
						await images.writeMany([
							{ id: 'other', blob },
							{ id: 'c', blob: null }
						])
					).isErr()
				).toBe(true);
				expect((await images.load('other'))._unsafeUnwrap()).toBeNull();
				expect((await storage.read()).isErr()).toBe(true);
				expect((await storage.replace({ local: {}, images: [] }, valid)).isErr()).toBe(true);
				expect(await get()).toEqual(record);
			}
		} finally {
			await put(legacy);
			db.close();
		}
	});
});

it('דוחה גרסה פיזית עתידית של מסד התמונות בלי לדרוס את תוכנו', async () => {
	const snapshot = value(await storage.read());
	const open = (version: number) =>
		new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open(IMAGES_DB, version);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	const upgraded = await open(2);
	try {
		const images = createImageStorage(() => indexedDB);
		expect((await images.open())._unsafeUnwrapErr().reason).toBe('future');
		expect((await storage.read()).isErr()).toBe(true);
		expect((await storage.replace({ local: {}, images: [] }, snapshot)).isErr()).toBe(true);
		const count = await new Promise<number>((resolve, reject) => {
			const request = upgraded.transaction(IMAGES_STORE).objectStore(IMAGES_STORE).count();
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
		expect(count).toBe(snapshot.images.length);
		expect(localStorage.getItem('wordys_shelves')).toBe(snapshot.local.wordys_shelves);
	} finally {
		upgraded.close();
		await new Promise<void>((resolve, reject) => {
			const request = indexedDB.deleteDatabase(IMAGES_DB);
			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}
});

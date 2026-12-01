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

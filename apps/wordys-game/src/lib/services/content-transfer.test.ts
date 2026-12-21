import { describe, expect, it, vi } from 'vitest';
import { err, ok, type Result } from 'learn-booster-kit';
import { defaultShelves } from '$lib/data/words';
import {
	bytesToBase64,
	imageToBlob,
	parseContentArchive,
	summarizeContent,
	validateContentArchive,
	type ContentError
} from './content-transfer';
import {
	readContentLocal,
	replaceContentLocal,
	type ContentSnapshot,
	type ContentStorage
} from './content-storage';
import {
	archiveSnapshot,
	createContentTransferService,
	snapshotArchive
} from './content-transfer-service';

const date = '2026-12-01T06:00:00.000Z';
const png =
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const fixture = () => ({
	schemaVersion: 1,
	exportedAt: date,
	wordys_shelves: [
		{
			id: 'teacher_shelf',
			name: 'Custom shelf',
			color: '#123456',
			coverBoxId: 'box_a',
			metadata: { owner: 'teacher' },
			boxes: [
				{
					id: 'box_a',
					name: 'First',
					color: 'orange',
					coverCardId: 'custom-card',
					cards: [
						{ id: 'custom-card', word: 'Custom word', note: 'metadata kept' },
						{ id: 'other-card', word: 'Other' }
					]
				},
				{
					id: 'box_b',
					name: 'Second',
					cards: [{ id: 'third-card', word: 'Third' }],
					coverCardId: ''
				}
			]
		}
	],
	selections: {
		wordys_selection_teacher_shelf_box_a: ['other-card', 'custom-card'],
		wordys_selection_teacher_shelf_box_b: []
	},
	images: [{ id: 'custom-card', savedAt: 123456, mimeType: 'image/png', base64: png }]
});

function value<T>(result: Result<T, ContentError>): T {
	if (result.isErr()) throw new Error(JSON.stringify(result.error));
	return result.value;
}
const archive = () => value(validateContentArchive(fixture()));

function memoryStorage() {
	const data = new Map<string, string>();
	return {
		get length() {
			return data.size;
		},
		key: (index: number) => [...data.keys()][index] ?? null,
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => {
			data.set(key, value);
		},
		removeItem: (key: string) => {
			data.delete(key);
		},
		clear: () => data.clear()
	} satisfies Storage;
}

function harness(initial = archive()) {
	const local = memoryStorage();
	value(replaceContentLocal(local, snapshotArchive(initial).local));
	local.setItem('learn-booster-profiles:v1', 'profiles untouched');
	local.setItem('wordys-settings', 'settings untouched');
	let images = snapshotArchive(initial).images;
	const storage: ContentStorage = {
		read: vi.fn(async () => ok({ local: value(readContentLocal(local)), images })),
		replace: vi.fn(async (next) => {
			const written = replaceContentLocal(local, next.local);
			if (written.isErr()) return written;
			images = next.images;
			return ok(undefined);
		})
	};
	const files: { json: string; name: string }[] = [];
	const download = vi.fn(async (json: string, name: string) => {
		files.push({ json, name });
		return ok(undefined);
	});
	return {
		local,
		storage,
		files,
		download,
		service: createContentTransferService(storage, download, () => date)
	};
}

describe('Wordys content archive and storage boundaries', () => {
	it('round-trips shelves, all selections, metadata and original uploaded image bytes through JSON and storage', async () => {
		const h = harness();
		expect(value(await h.service.exportContent())).toEqual({
			shelves: 1,
			boxes: 2,
			words: 3,
			images: 1
		});
		const exported = h.files[0];
		expect(value(parseContentArchive(exported.json))).toEqual(fixture());
		expect(exported.name).toMatch(/^wordys-content-.*\.json$/);
		const before = value(await h.storage.read());
		value(await h.storage.replace({ local: { wordys_shelves: '[]' }, images: [] }, before));
		const afterClear = value(await h.storage.read());
		expect(afterClear.images).toEqual([]);
		const imported = value(await h.service.importContent(exported.json, true));
		expect(imported).toEqual(fixture());
		const restored = value(await archiveSnapshot(value(await h.storage.read()), date));
		expect(restored).toEqual(fixture());
		expect(new Uint8Array(await imageToBlob(restored.images[0]).arrayBuffer())).toEqual(
			Uint8Array.from(atob(png), (char) => char.charCodeAt(0))
		);
		expect(h.local.getItem('learn-booster-profiles:v1')).toBe('profiles untouched');
		expect(h.local.getItem('wordys-settings')).toBe('settings untouched');
		expect(value(parseContentArchive(h.files[1].json)).wordys_shelves).toEqual([]);
		expect(h.files[1].name).toContain('-backup-');
	});

	it('backs up the complete previous content before replacing or removing any storage entry', async () => {
		const h = harness();
		const empty = { ...fixture(), wordys_shelves: [], selections: {}, images: [] };
		const order: string[] = [];
		const replace = h.storage.replace;
		h.download.mockImplementation(async (json, name) => {
			order.push('backup');
			expect(value(parseContentArchive(json))).toEqual(fixture());
			expect(name).toContain('-backup-');
			expect(replace).not.toHaveBeenCalled();
			return ok(undefined);
		});
		h.storage.replace = async (...args) => {
			order.push('write');
			return replace(...args);
		};
		expect((await h.service.importContent(JSON.stringify(empty), true)).isOk()).toBe(true);
		expect(order).toEqual(['backup', 'write']);
		expect(h.local.getItem('wordys_shelves')).toBe(
			JSON.stringify({ schemaVersion: 1, shelves: [] })
		);
		expect(h.local.getItem('wordys_selection_teacher_shelf_box_a')).toBeNull();
		expect(value(await h.storage.read()).images).toEqual([]);
	});

	it.each([
		['JSON', '{broken'],
		['unknown schema', JSON.stringify({ ...fixture(), schemaVersion: 2 })],
		[
			'invalid live word',
			JSON.stringify({
				...fixture(),
				wordys_shelves: [
					{ id: 's', name: 'S', boxes: [{ id: 'b', name: 'B', cards: [{ id: 'a', word: '' }] }] }
				]
			})
		],
		['missing images', JSON.stringify({ ...fixture(), images: undefined })],
		[
			'wrong words',
			JSON.stringify({ ...fixture(), wordys_shelves: [{ id: 's', name: 'bad', boxes: 'wrong' }] })
		],
		[
			'invalid base64',
			JSON.stringify({ ...fixture(), images: [{ ...fixture().images[0], base64: '@@@=' }] })
		],
		[
			'noncanonical base64',
			JSON.stringify({ ...fixture(), images: [{ ...fixture().images[0], base64: 'AB==' }] })
		],
		[
			'invalid image id',
			JSON.stringify({ ...fixture(), images: [{ ...fixture().images[0], id: '' }] })
		],
		[
			'invalid selection value',
			JSON.stringify({
				...fixture(),
				selections: { wordys_selection_teacher_shelf_box_a: ['custom-card', 42] }
			})
		],
		['array as selection map', JSON.stringify({ ...fixture(), selections: [] })],
		['unknown selection key', JSON.stringify({ ...fixture(), selections: { unrelated: [] } })],
		[
			'invalid box cover type',
			JSON.stringify({
				...fixture(),
				wordys_shelves: [{ ...fixture().wordys_shelves[0], coverBoxId: 42 }]
			})
		],
		[
			'invalid card cover type',
			JSON.stringify({
				...fixture(),
				wordys_shelves: [
					{
						...fixture().wordys_shelves[0],
						boxes: [{ ...fixture().wordys_shelves[0].boxes[0], coverCardId: false }]
					}
				]
			})
		],
		[
			'duplicate image',
			JSON.stringify({ ...fixture(), images: [fixture().images[0], fixture().images[0]] })
		],
		[
			'duplicate shelf',
			JSON.stringify({
				...fixture(),
				wordys_shelves: [fixture().wordys_shelves[0], fixture().wordys_shelves[0]]
			})
		],
		['invalid date', JSON.stringify({ ...fixture(), exportedAt: '2026-02-31T06:00:00.000Z' })]
	])(
		'rejects %s without reading, downloading or mutating existing content',
		async (_label, json) => {
			const h = harness();
			const before = value(readContentLocal(h.local));
			expect((await h.service.importContent(json, true)).isErr()).toBe(true);
			expect(h.storage.read).not.toHaveBeenCalled();
			expect(h.storage.replace).not.toHaveBeenCalled();
			expect(h.download).not.toHaveBeenCalled();
			expect(value(readContentLocal(h.local))).toEqual(before);
		}
	);

	it('does not read or write when the explicit replacement confirmation is cancelled', async () => {
		const h = harness();
		expect(await h.service.importContent(JSON.stringify(fixture()), false)).toEqual(
			err({ kind: 'cancelled' })
		);
		expect(h.storage.read).not.toHaveBeenCalled();
		expect(h.storage.replace).not.toHaveBeenCalled();
		expect(h.download).not.toHaveBeenCalled();
	});

	it.each(['returned error', 'thrown error'])(
		'does not mutate when backup download fails: %s',
		async (failure) => {
			const h = harness();
			const before = value(await h.storage.read());
			const download = vi.fn(async () => {
				if (failure === 'thrown error') throw new Error('download blocked');
				return err<void, ContentError>({ kind: 'download' });
			});
			const service = createContentTransferService(h.storage, download, () => date);
			expect(
				(await service.importContent(JSON.stringify(fixture()), true))._unsafeUnwrapErr().kind
			).toBe('backup');
			expect(h.storage.replace).not.toHaveBeenCalled();
			expect(value(await h.storage.read())).toEqual(before);
		}
	);

	it('rejects a second import and export while a backup is still downloading', async () => {
		const h = harness();
		let release!: () => void;
		const waiting = new Promise<void>((resolve) => {
			release = resolve;
		});
		const download = vi.fn(async () => {
			await waiting;
			return ok(undefined);
		});
		const service = createContentTransferService(h.storage, download, () => date);
		const first = service.importContent(JSON.stringify(fixture()), true);
		await vi.waitFor(() => expect(download).toHaveBeenCalledOnce());
		expect(service.busy).toBe(true);
		expect(await service.importContent(JSON.stringify(fixture()), true)).toEqual(
			err({ kind: 'busy' })
		);
		expect(await service.exportContent()).toEqual(err({ kind: 'busy' }));
		expect(h.storage.replace).not.toHaveBeenCalled();
		release();
		expect((await first).isOk()).toBe(true);
		expect(service.busy).toBe(false);
	});

	it('propagates read and write failures as Result and releases the operation lock', async () => {
		const h = harness();
		vi.mocked(h.storage.read).mockResolvedValueOnce(err({ kind: 'read' }));
		expect(await h.service.exportContent()).toEqual(err({ kind: 'read' }));
		vi.mocked(h.storage.replace).mockResolvedValueOnce(err({ kind: 'write' }));
		expect(await h.service.importContent(JSON.stringify(fixture()), true)).toEqual(
			err({ kind: 'write' })
		);
		expect(h.service.busy).toBe(false);
		expect((await h.service.exportContent()).isOk()).toBe(true);
	});

	it('refuses replacement if a stored selection has a malformed value that cannot be backed up', async () => {
		const h = harness();
		h.local.setItem('wordys_selection_stale_deleted_box', '{"wrong":"format"}');
		const before = h.local.getItem('wordys_shelves');
		expect(readContentLocal(h.local).isErr()).toBe(true);
		expect((await h.service.importContent(JSON.stringify(fixture()), true)).isErr()).toBe(true);
		expect(h.storage.replace).not.toHaveBeenCalled();
		expect(h.download).not.toHaveBeenCalled();
		expect(h.local.getItem('wordys_shelves')).toBe(before);
		expect(h.local.getItem('wordys_selection_stale_deleted_box')).toBe('{"wrong":"format"}');
	});

	it('round-trips stale selections and orphan images after the merged deletion actions, while cover references are repaired', async () => {
		const original = fixture();
		original.wordys_shelves[0].boxes[1].cards[0].word = 'Third';
		const h = harness(
			value(
				validateContentArchive({
					...original,
					wordys_shelves: [
						...original.wordys_shelves,
						{
							id: 'removed_shelf',
							name: 'To remove',
							boxes: [
								{
									id: 'removed_box',
									name: 'To remove',
									cards: [{ id: 'removed-card', word: 'Removed' }]
								}
							]
						}
					],
					selections: {
						...original.selections,
						wordys_selection_removed_shelf_removed_box: ['removed-card']
					},
					images: [
						...original.images,
						{ ...original.images[0], id: 'already-orphaned-image', savedAt: 123457 }
					]
				})
			)
		);
		vi.stubGlobal('localStorage', h.local);
		vi.doMock('$app/environment', () => ({ browser: true }));
		const { imageStorage } = await import('./card-images.svelte');
		// מדמים רק IO תמונות ממתין/שנכשל; פעולות המחיקה והכתיבה המקומית הן של המוצר.
		const readImages = vi.spyOn(imageStorage, 'readMany').mockResolvedValue(ok(new Map()));
		const remove = vi.spyOn(imageStorage, 'writeMany').mockResolvedValue(ok(undefined));
		try {
			const { shelvesStore } = await import('../stores/shelves.svelte');
			const { cardEditor } = await import('./card-editor');
			await cardEditor.deleteContent({
				kind: 'delete-card',
				shelfId: 'teacher_shelf',
				boxId: 'box_a',
				cardId: 'custom-card',
				expectedRevision: shelvesStore.revision
			});
			shelvesStore.updateShelf('teacher_shelf', 'Custom shelf', '#123456', 'box_b');
			await cardEditor.deleteContent({
				kind: 'delete-box',
				shelfId: 'teacher_shelf',
				boxId: 'box_b',
				expectedRevision: shelvesStore.revision
			});
			await cardEditor.deleteContent({
				kind: 'delete-shelf',
				shelfId: 'removed_shelf',
				expectedRevision: shelvesStore.revision
			});
			const persisted = JSON.parse(h.local.getItem('wordys_shelves')!).shelves;
			expect(persisted[0].coverBoxId).toBeUndefined();
			expect(persisted[0].boxes[0].coverCardId).toBeUndefined();
			expect(persisted[0].boxes[0].cards.map((card: { id: string }) => card.id)).toEqual([
				'other-card'
			]);
			expect(h.local.getItem('wordys_selection_teacher_shelf_box_a')).toBe(
				JSON.stringify({ schemaVersion: 1, ids: ['other-card', 'custom-card'] })
			);
			expect(h.local.getItem('wordys_selection_teacher_shelf_box_b')).toBe(
				JSON.stringify({ schemaVersion: 1, ids: [] })
			);
			expect(h.local.getItem('wordys_selection_removed_shelf_removed_box')).toBe(
				JSON.stringify({ schemaVersion: 1, ids: ['removed-card'] })
			);
			expect(remove).toHaveBeenCalledWith([{ id: 'custom-card', blob: null }]);
			expect((await h.service.exportContent()).isOk()).toBe(true);
			const exported = h.files[0].json;
			const expected = value(parseContentArchive(exported));
			expect(expected.wordys_shelves).toEqual(persisted);
			expect(expected.selections).toEqual({
				...original.selections,
				wordys_selection_removed_shelf_removed_box: ['removed-card']
			});
			expect(expected.images.map((image) => image.id)).toEqual([
				'custom-card',
				'already-orphaned-image'
			]);
			const replace = h.storage.replace;
			h.storage.replace = async (...args) => {
				expect(value(parseContentArchive(h.files.at(-1)!.json))).toEqual(expected);
				return replace(...args);
			};
			const empty = JSON.stringify({ ...original, wordys_shelves: [], selections: {}, images: [] });
			expect((await h.service.importContent(empty, true)).isOk()).toBe(true);
			expect(value(parseContentArchive(h.files[1].json))).toEqual(expected);
			expect(h.files[1].name).toContain('-backup-');
			h.storage.replace = replace;
			expect((await h.service.importContent(exported, true)).isOk()).toBe(true);
			expect(value(await archiveSnapshot(value(await h.storage.read()), date))).toEqual(expected);
			for (const image of value(await h.storage.read()).images)
				expect(bytesToBase64(new Uint8Array(await image.blob.arrayBuffer()))).toBe(png);
		} finally {
			remove.mockRestore();
			readImages.mockRestore();
			vi.doUnmock('$app/environment');
			vi.unstubAllGlobals();
		}
	});

	it('preserves every prefixed string-array selection, including duplicates and unknown box ids', async () => {
		const original = fixture();
		const expected = value(
			validateContentArchive({
				...original,
				selections: {
					...original.selections,
					wordys_selection_: ['', 'missing', 'missing'],
					wordys_selection_stale_deleted_box: ['deleted-card']
				}
			})
		);
		const h = harness(expected);
		expect((await h.service.exportContent()).isOk()).toBe(true);
		expect(value(parseContentArchive(h.files[0].json))).toEqual(expected);
		expect((await h.service.importContent(h.files[0].json, true)).isOk()).toBe(true);
		expect(value(await archiveSnapshot(value(await h.storage.read()), date))).toEqual(expected);
	});

	it('exports effective defaults without creating or changing localStorage values', async () => {
		const empty: ContentSnapshot = { local: {}, images: [] };
		const exported = value(await archiveSnapshot(empty, date));
		expect(exported.wordys_shelves).toEqual(defaultShelves);
		expect(empty.local).toEqual({});
		expect(summarizeContent(exported).words).toBeGreaterThan(0);
	});

	it('restores exact local values after a partial quota failure and preserves unrelated keys', () => {
		const local = memoryStorage();
		local.setItem('wordys_shelves', '[  ]');
		local.setItem('wordys_selection_old', '[]');
		local.setItem('learn-booster-profiles:v1', 'keep');
		const original = value(readContentLocal(local));
		const setter = local.setItem;
		let failed = false;
		local.setItem = (key, contents) => {
			if (key === 'wordys_selection_failing' && !failed) {
				failed = true;
				throw new Error('quota');
			}
			setter(key, contents);
		};
		expect(
			replaceContentLocal(local, {
				wordys_shelves: JSON.stringify(fixture().wordys_shelves),
				wordys_selection_new: '[]',
				wordys_selection_failing: '[]'
			})._unsafeUnwrapErr().kind
		).toBe('write');
		expect(value(readContentLocal(local))).toEqual(original);
		expect(local.getItem('learn-booster-profiles:v1')).toBe('keep');
	});

	it('preserves arbitrary binary data when base64 encoding crosses a chunk boundary', () => {
		const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => i % 256);
		const decoded = atob(bytesToBase64(bytes));
		expect(Uint8Array.from(decoded, (char) => char.charCodeAt(0))).toEqual(bytes);
	});
});

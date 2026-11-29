import { describe, expect, it } from 'vitest';
import { err, ok, type Result } from 'learn-booster-kit';
import { createCardEditor, type EditorPorts } from './card-editor';
import { createContentPersistence, SHELVES_KEY } from '$lib/content/persistence';
import type { ImageStorageError, ImageWrite } from '$lib/content/image-storage';
import type { Shelf } from '$lib/types';

const defaults: Shelf[] = [
	{
		id: 's',
		name: 'S',
		coverBoxId: 'b',
		boxes: [{ id: 'b', name: 'B', coverCardId: 'a', cards: [{ id: 'a', word: 'original' }] }]
	}
];
function harness() {
	const metadata = new Map<string, string>();
	let failMetadata = false;
	const content = createContentPersistence(
		() => ({
			getItem: (key) => metadata.get(key) ?? null,
			setItem(key, raw) {
				if (failMetadata) throw new Error('quota');
				metadata.set(key, raw);
			}
		}),
		defaults
	);
	content.load()._unsafeUnwrap();
	const old = new Blob(['old']);
	const blobs = new Map([['a', old]]);
	let writeCount = 0;
	let failWrite = 0;
	const publications: ImageWrite[][] = [];
	let afterWrite: (() => void) | undefined;
	const ports: EditorPorts = {
		content,
		images: {
			async readMany(ids) {
				return ok(new Map(ids.map((id) => [id, blobs.get(id) ?? null])));
			},
			async writeMany(writes): Promise<Result<void, ImageStorageError>> {
				writeCount += 1;
				if (writeCount === failWrite)
					return err({ kind: 'image-storage', operation: 'write', reason: 'abort' });
				for (const write of writes) {
					if (write.blob) blobs.set(write.id, write.blob);
					else blobs.delete(write.id);
				}
				afterWrite?.();
				return ok(undefined);
			}
		},
		decode: async () => ok({ width: 1, height: 1 }),
		publish(writes) {
			publications.push([...writes]);
		},
		createId: () => 'new'
	};
	return {
		content,
		metadata,
		blobs,
		old,
		ports,
		publications,
		failMetadata: () => (failMetadata = true),
		failWrite: (n: number) => (failWrite = n),
		afterWrite: (fn: () => void) => (afterWrite = fn),
		editor: createCardEditor(ports)
	};
}
describe('serialized card editor and compensation', () => {
	it('edits existing CDN text without an upload and rejects empty/new-without-image before IO', async () => {
		const h = harness();
		const revision = h.content.snapshot().revision;
		expect(
			(
				await h.editor.saveCard({
					shelfId: 's',
					boxId: 'b',
					cardId: 'a',
					draft: { word: ' changed ' },
					expectedRevision: revision
				})
			).isOk()
		).toBe(true);
		expect(h.content.snapshot().shelves[0].boxes[0].cards[0].word).toBe('changed');
		expect(h.publications).toEqual([]);
		const nextRevision = h.content.snapshot().revision;
		expect(
			(
				await h.editor.saveCard({
					shelfId: 's',
					boxId: 'b',
					draft: { word: ' ' },
					image: new Blob(['x']),
					expectedRevision: nextRevision
				})
			).isErr()
		).toBe(true);
		expect(
			(
				await h.editor.saveCard({
					shelfId: 's',
					boxId: 'b',
					draft: { word: 'new' },
					expectedRevision: nextRevision
				})
			)._unsafeUnwrapErr()
		).toMatchObject({ kind: 'image-required' });
		expect(h.blobs.size).toBe(1);
	});
	it('restores original image after metadata quota failure and preserves the prior content snapshot', async () => {
		const h = harness();
		const before = h.content.snapshot();
		h.failMetadata();
		const result = await h.editor.saveCard({
			shelfId: 's',
			boxId: 'b',
			cardId: 'a',
			draft: { word: 'changed' },
			image: new Blob(['new']),
			expectedRevision: before.revision
		});
		expect(result._unsafeUnwrapErr()).toMatchObject({ kind: 'storage' });
		expect(h.content.snapshot()).toEqual(before);
		expect(h.blobs.get('a')).toBe(h.old);
		expect(h.publications).toEqual([]);
	});
	it('reports partial compensation failure with affected ids', async () => {
		const h = harness();
		h.failMetadata();
		h.failWrite(2);
		const result = await h.editor.deleteContent({
			kind: 'delete-box',
			shelfId: 's',
			boxId: 'b',
			expectedRevision: h.content.snapshot().revision
		});
		expect(result._unsafeUnwrapErr()).toMatchObject({
			kind: 'compensation',
			ids: ['a'],
			original: { kind: 'storage' },
			rollback: { reason: 'abort' }
		});
		expect(h.content.snapshot().shelves[0].boxes).toHaveLength(1);
	});
	it('compensates an external metadata conflict after IDB commit without overwriting the other tab', async () => {
		const h = harness();
		h.afterWrite(() => h.metadata.set(SHELVES_KEY, 'external'));
		const result = await h.editor.deleteContent({
			kind: 'delete-card',
			shelfId: 's',
			boxId: 'b',
			cardId: 'a',
			expectedRevision: h.content.snapshot().revision
		});
		expect(result._unsafeUnwrapErr()).toMatchObject({ kind: 'conflict' });
		expect(h.metadata.get(SHELVES_KEY)).toBe('external');
		expect(h.blobs.get('a')).toBe(h.old);
		expect(h.publications).toEqual([]);
	});
	it('serializes competing submissions and rejects the second stale expected revision', async () => {
		const h = harness();
		const expectedRevision = h.content.snapshot().revision;
		const input = {
			shelfId: 's',
			boxId: 'b',
			cardId: 'a',
			draft: { word: 'first' },
			expectedRevision
		};
		const first = h.editor.saveCard(input);
		const second = h.editor.saveCard({ ...input, draft: { word: 'second' } });
		expect((await first).isOk()).toBe(true);
		expect((await second)._unsafeUnwrapErr()).toMatchObject({ kind: 'conflict' });
		expect(h.content.snapshot().shelves[0].boxes[0].cards[0].word).toBe('first');
	});
	it('deletes a whole shelf with cover repair and publishes only committed removals', async () => {
		const h = harness();
		const result = await h.editor.deleteContent({
			kind: 'delete-shelf',
			shelfId: 's',
			expectedRevision: h.content.snapshot().revision
		});
		expect(result.isOk()).toBe(true);
		expect(h.content.snapshot().shelves).toEqual([]);
		expect(h.blobs.size).toBe(0);
		expect(h.publications).toEqual([[{ id: 'a', blob: null }]]);
	});
});

import { err, ok, type Result } from 'learn-booster-kit';
import {
	applyContentChange,
	parseCardDraft,
	type ContentChange,
	type Shelf
} from '$lib/content/content-model';
import type { ContentSnapshot, PersistenceError } from '$lib/content/persistence';
import type { ImageStorageError, ImageWrite } from '$lib/content/image-storage';
import { decodeImage, type ImageError, type ImageFacts } from './image-validation';
import { shelvesStore } from '$lib/stores/shelves.svelte';
import { cardImageStore, imageStorage } from './card-images.svelte';

export type EditorError =
	| PersistenceError
	| ImageStorageError
	| ImageError
	| { kind: 'image-required' }
	| { kind: 'editor'; cause: unknown }
	| {
			kind: 'compensation';
			ids: string[];
			original: PersistenceError;
			rollback: ImageStorageError;
	  };
export interface EditorPorts {
	content: {
		snapshot(): ContentSnapshot;
		check(snapshot: ContentSnapshot): Result<void, PersistenceError>;
		commit(
			shelves: readonly Shelf[],
			snapshot: ContentSnapshot
		): Result<ContentSnapshot, PersistenceError>;
	};
	images: {
		readMany(ids: readonly string[]): Promise<Result<Map<string, Blob | null>, ImageStorageError>>;
		writeMany(writes: readonly ImageWrite[]): Promise<Result<void, ImageStorageError>>;
	};
	decode(blob: Blob): Promise<Result<ImageFacts, ImageError>>;
	publish(writes: readonly ImageWrite[]): void;
	createId(): string;
}
export interface SaveCardInput {
	shelfId: string;
	boxId: string;
	cardId?: string;
	draft: unknown;
	image?: Blob | null;
	expectedRevision: number;
}
export type DeleteContentInput = Extract<
	ContentChange,
	{ kind: 'delete-card' | 'delete-box' | 'delete-shelf' }
> & { expectedRevision: number };

/** תור מקומי ושחזור blobs בכשל metadata. אינו נעילה חוצת טאבים או יומן קריסה. */
export function createCardEditor(ports: EditorPorts) {
	let tail: Promise<void> = Promise.resolve();
	function enqueue<T>(
		operation: () => Promise<Result<T, EditorError>>
	): Promise<Result<T, EditorError>> {
		const result = tail.then(async () => {
			try {
				return await operation();
			} catch (cause) {
				return err<T, EditorError>({ kind: 'editor', cause });
			}
		});
		tail = result.then(() => undefined);
		return result;
	}
	async function persist(
		shelves: Shelf[],
		writes: ImageWrite[],
		snapshot: ContentSnapshot
	): Promise<Result<ContentSnapshot, EditorError>> {
		const current = ports.content.check(snapshot);
		if (current.isErr()) return err(current.error);
		if (writes.length === 0) return ports.content.commit(shelves, snapshot);
		const originals = await ports.images.readMany(writes.map((write) => write.id));
		if (originals.isErr()) return err(originals.error);
		const stillCurrent = ports.content.check(snapshot);
		if (stillCurrent.isErr()) return err(stillCurrent.error);
		const written = await ports.images.writeMany(writes);
		if (written.isErr()) return err(written.error);
		const committed = ports.content.commit(shelves, snapshot);
		if (committed.isErr()) {
			const rollback = await ports.images.writeMany(
				writes.map((write) => ({ id: write.id, blob: originals.value.get(write.id) ?? null }))
			);
			if (rollback.isErr())
				return err({
					kind: 'compensation',
					ids: writes.map((write) => write.id),
					original: committed.error,
					rollback: rollback.error
				});
			return err(committed.error);
		}
		ports.publish(writes);
		return committed;
	}
	function saveCard(
		input: SaveCardInput
	): Promise<Result<{ cardId: string; snapshot: ContentSnapshot }, EditorError>> {
		const request = { ...input };
		const draft = parseCardDraft(input.draft);
		return enqueue(async () => {
			if (draft.isErr()) return err(draft.error);
			const snapshot = ports.content.snapshot();
			if (snapshot.revision !== request.expectedRevision) return err({ kind: 'conflict' });
			if (!request.cardId && !request.image) return err({ kind: 'image-required' });
			if (request.image) {
				const decoded = await ports.decode(request.image);
				if (decoded.isErr()) return err(decoded.error);
			}
			const cardId = request.cardId ?? ports.createId();
			const candidate = applyContentChange(snapshot.shelves, {
				kind: 'save-card',
				shelfId: request.shelfId,
				boxId: request.boxId,
				card: { id: cardId, word: draft.value.word },
				existing: request.cardId !== undefined
			});
			if (candidate.isErr()) return err(candidate.error);
			const saved = await persist(
				candidate.value.shelves,
				request.image ? [{ id: cardId, blob: request.image }] : [],
				snapshot
			);
			return saved.map((snapshot) => ({ cardId, snapshot }));
		});
	}
	function deleteContent(input: DeleteContentInput): Promise<Result<ContentSnapshot, EditorError>> {
		const request = { ...input };
		return enqueue(async () => {
			const snapshot = ports.content.snapshot();
			if (snapshot.revision !== request.expectedRevision) return err({ kind: 'conflict' });
			const candidate = applyContentChange(snapshot.shelves, request);
			if (candidate.isErr()) return err(candidate.error);
			return persist(
				candidate.value.shelves,
				candidate.value.removedCardIds.map((id) => ({ id, blob: null })),
				snapshot
			);
		});
	}
	return { saveCard, deleteContent };
}
export const cardEditor = createCardEditor({
	content: shelvesStore,
	images: imageStorage,
	decode: decodeImage,
	publish: cardImageStore.publish,
	createId: () => crypto.randomUUID()
});

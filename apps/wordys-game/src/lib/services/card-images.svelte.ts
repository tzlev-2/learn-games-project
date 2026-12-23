import { SvelteMap } from 'svelte/reactivity';
import { err, ok, type Result } from 'learn-booster-kit';
import {
	createImageStorage,
	type ImageStorageError,
	type ImageWrite
} from '$lib/content/image-storage';
import { decodeImage, decodeImageUrl, type ImageError } from './image-validation';
import { savedFile } from './media-cache';

export type CardImageState =
	| { status: 'loading'; revision: number }
	| { status: 'ready'; source: 'custom' | 'cdn'; url: string; revision: number }
	| { status: 'missing'; revision: number }
	| { status: 'error'; kind: string; reason: string; revision: number };
export const imageStorage = createImageStorage(() =>
	typeof indexedDB === 'undefined' ? undefined : indexedDB
);
const cache = new SvelteMap<string, CardImageState>();
const revisions = new SvelteMap<string, number>();
const pending = new SvelteMap<string, Promise<CardImageState>>();
const revisionOf = (id: string) => revisions.get(id) ?? 0;
function release(image?: CardImageState) {
	if (image?.status === 'ready' && image.url.startsWith('blob:')) URL.revokeObjectURL(image.url);
}
function invalidate(id: string) {
	revisions.set(id, revisionOf(id) + 1);
	pending.delete(id);
	release(cache.get(id));
	cache.delete(id);
}

/** קריאה תגובתית בלבד. הטעינה מופעלת ב-ensure מתוך lifecycle. */
function state(id: string): CardImageState {
	return cache.get(id) ?? { status: 'loading', revision: revisionOf(id) };
}
function publish(id: string, blob: Blob | null) {
	invalidate(id);
	if (blob) {
		try {
			cache.set(id, {
				status: 'ready',
				source: 'custom',
				url: URL.createObjectURL(blob),
				revision: revisionOf(id)
			});
		} catch {
			cache.set(id, {
				status: 'error',
				kind: 'image',
				reason: 'unavailable',
				revision: revisionOf(id)
			});
		}
	}
}
async function ensure(id: string, cdnUrl: string | null): Promise<CardImageState> {
	const known = cache.get(id);
	if (known) return known;
	const underway = pending.get(id);
	if (underway) return underway;
	const revision = revisionOf(id);
	const task = (async (): Promise<CardImageState> => {
		const loaded = await imageStorage.load(id);
		let next: CardImageState;
		if (loaded.isErr())
			next = { status: 'error', kind: loaded.error.kind, reason: loaded.error.reason, revision };
		else if (loaded.value) {
			const decoded = await decodeImage(loaded.value);
			if (decoded.isErr())
				next = {
					status: 'error',
					kind: decoded.error.kind,
					reason: decoded.error.reason,
					revision
				};
			else if (revision !== revisionOf(id)) return state(id);
			else {
				try {
					next = {
						status: 'ready',
						source: 'custom',
						url: URL.createObjectURL(loaded.value),
						revision
					};
				} catch {
					next = { status: 'error', kind: 'image', reason: 'unavailable', revision };
				}
			}
		} else if (cdnUrl) {
			// עותק שנשמר לתרגול ללא רשת מוצג גם כשהמקור אינו זמין.
			const saved = await savedFile(cdnUrl);
			const local = saved && (await decodeImage(saved)).isOk() ? saved : undefined;
			const decoded = local ? null : await decodeImageUrl(cdnUrl);
			next = decoded?.isErr()
				? { status: 'error', kind: decoded.error.kind, reason: decoded.error.reason, revision }
				: {
						status: 'ready',
						source: 'cdn',
						url: local ? URL.createObjectURL(local) : cdnUrl,
						revision
					};
		} else next = { status: 'missing', revision };
		if (revision !== revisionOf(id)) {
			release(next);
			return state(id);
		}
		cache.set(id, next);
		return next;
	})();
	pending.set(id, task);
	try {
		return await task;
	} finally {
		if (pending.get(id) === task) pending.delete(id);
	}
}

export const cardImageStore = {
	/** מבטל את כל ההבטחות והקאש אחרי ייבוא תוכן, כולל תוצאות שיגיעו באיחור. */
	invalidateAll() {
		for (const id of new Set([...cache.keys(), ...revisions.keys(), ...pending.keys()]))
			invalidate(id);
	},
	state,
	ensure,
	load: imageStorage.load,
	get(id: string): string | null {
		const current = state(id);
		return current.status === 'ready' && current.source === 'custom' ? current.url : null;
	},
	hasCached(id: string) {
		return this.get(id) !== null;
	},
	/** כתיבה ישירה מוגנת; שירות העריכה משתמש ב-writeMany לפני פרסום משותף. */
	async save(id: string, blob: Blob): Promise<Result<void, ImageStorageError | ImageError>> {
		const decoded = await decodeImage(blob);
		if (decoded.isErr()) return err(decoded.error);
		const saved = await imageStorage.save(id, blob);
		if (saved.isErr()) return err(saved.error);
		publish(id, blob);
		return ok(undefined);
	},
	async remove(id: string): Promise<Result<void, ImageStorageError>> {
		const removed = await imageStorage.remove(id);
		if (removed.isErr()) return err(removed.error);
		invalidate(id);
		return ok(undefined);
	},
	/** מפרסם רק אחרי commit של metadata; URLs שמורים שייכים לקאש. */
	publish(writes: readonly ImageWrite[]) {
		for (const write of writes) publish(write.id, write.blob);
	},
	reportError(id: string, revision: number) {
		if (revision === revisionOf(id)) {
			release(cache.get(id));
			cache.set(id, { status: 'error', kind: 'image', reason: 'decode', revision });
		}
	},
	retry(id: string) {
		invalidate(id);
	}
};

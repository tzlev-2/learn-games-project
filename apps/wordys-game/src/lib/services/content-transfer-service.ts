import { err, ok, type Result } from 'learn-booster-kit';
import { decodeLocal, encodeLocal } from '../migrations/local-content';
import { readImage } from '../migrations/readers';
import { decodeShelves } from '../content/content-model';
import { defaultShelves } from '$lib/data/words';
import {
	bytesToBase64,
	imageToBlob,
	parseContentArchive,
	summarizeContent,
	validateContentArchive,
	type ContentArchive,
	type ContentError,
	type ContentSummary
} from './content-transfer';
import type { ContentSnapshot, ContentStorage } from './content-storage';

export type DownloadContent = (
	json: string,
	filename: string
) => Promise<Result<void, ContentError>>;

/** מונע העברות מקבילות בלשוניות שתומכות ב־Web Locks, בלי להמתין בתור. */
export async function withContentTransferLock<T>(
	action: () => Promise<Result<T, ContentError>>
): Promise<Result<T, ContentError>> {
	try {
		if (typeof navigator !== 'undefined' && navigator.locks)
			return await navigator.locks.request(
				'wordys-content-transfer',
				{ ifAvailable: true },
				(lock) => (lock ? action() : err({ kind: 'busy' }))
			);
		return await action();
	} catch (cause) {
		return err({ kind: 'busy', detail: String(cause) });
	}
}

/** יוצר ארכיון מכל תוכן הדפדפן, עם בתים מקוריים ומועד שמירת התמונות. */
export async function archiveSnapshot(
	snapshot: ContentSnapshot,
	date: string
): Promise<Result<ContentArchive, ContentError>> {
	try {
		const local = decodeLocal(snapshot.local);
		if (local.isErr()) return err({ kind: 'validation', detail: local.error });
		for (const image of snapshot.images) {
			const parsed = readImage(image);
			if (!parsed.ok) return err({ kind: 'validation', detail: parsed.reason });
		}
		const images = await Promise.all(
			snapshot.images.map(async (image) => ({
				id: image.id,
				savedAt: image.savedAt,
				mimeType: image.blob.type,
				base64: bytesToBase64(new Uint8Array(await image.blob.arrayBuffer()))
			}))
		);
		return validateContentArchive({
			schemaVersion: 1,
			exportedAt: date,
			wordys_shelves: local.value.shelves ?? defaultShelves,
			selections: local.value.selections,
			images
		});
	} catch (cause) {
		return err({ kind: 'read', detail: String(cause) });
	}
}

/** מכין ערכים לכתיבה רק לאחר ולידציה מוצלחת. */
export function snapshotArchive(archive: ContentArchive): ContentSnapshot {
	return {
		local: encodeLocal({ shelves: archive.wordys_shelves, selections: archive.selections }),
		images: archive.images.map((image) => ({
			schemaVersion: 1,
			id: image.id,
			savedAt: image.savedAt,
			blob: imageToBlob(image)
		}))
	};
}

/** שירות העברה: אישור מפורש ושליחת גיבוי להורדה הם תנאי מקדים לכל כתיבה. */
export function createContentTransferService(
	storage: ContentStorage,
	download: DownloadContent,
	now = () => new Date().toISOString()
) {
	let busy = false;
	const filename = (date: string, backup = false) =>
		`wordys-content${backup ? '-backup' : ''}-${date.replace(/[:.]/g, '-')}.json`;
	return {
		get busy() {
			return busy;
		},
		async exportContent(): Promise<Result<ContentSummary, ContentError>> {
			if (busy) return err({ kind: 'busy' });
			busy = true;
			try {
				const stored = await storage.read();
				if (stored.isErr()) return err(stored.error);
				const archive = await archiveSnapshot(stored.value, now());
				if (archive.isErr()) return err(archive.error);
				const saved = await download(
					JSON.stringify(archive.value, null, 2),
					filename(archive.value.exportedAt)
				);
				return saved.isErr() ? err(saved.error) : ok(summarizeContent(archive.value));
			} catch (cause) {
				return err({ kind: 'download', detail: String(cause) });
			} finally {
				busy = false;
			}
		},
		async importContent(
			json: string,
			confirmed: boolean
		): Promise<Result<ContentArchive, ContentError>> {
			if (!confirmed) return err({ kind: 'cancelled' });
			if (busy) return err({ kind: 'busy' });
			const incoming = parseContentArchive(json);
			if (incoming.isErr()) return err(incoming.error);
			// ארכיון v1 יכול להכיל גם מילים ריקות. אין להחליף בו נתונים אם המשחק לא יוכל לטעון אותם.
			if (decodeShelves(incoming.value.wordys_shelves).isErr())
				return err({ kind: 'validation', detail: 'invalid-shelves' });
			busy = true;
			try {
				// מכינים את כל ה-Blobs לפני יצירת גיבוי ולפני פתיחת טרנזקציה משנת מצב.
				const next = snapshotArchive(incoming.value);
				const stored = await storage.read();
				if (stored.isErr()) return err(stored.error);
				const backup = await archiveSnapshot(stored.value, now());
				if (backup.isErr()) return err({ kind: 'backup', detail: backup.error.detail });
				let saved: Result<void, ContentError>;
				try {
					saved = await download(
						JSON.stringify(backup.value, null, 2),
						filename(backup.value.exportedAt, true)
					);
				} catch (cause) {
					return err({ kind: 'backup', detail: String(cause) });
				}
				if (saved.isErr()) return err({ kind: 'backup', detail: saved.error.detail });
				const written = await storage.replace(next, stored.value);
				return written.isErr() ? err(written.error) : ok(incoming.value);
			} catch (cause) {
				return err({ kind: 'write', detail: String(cause) });
			} finally {
				busy = false;
			}
		}
	};
}

/** מוריד קובץ JSON ומחזיר כשל בלי לאפשר לשירות להמשיך לכתיבה. */
export const downloadContent: DownloadContent = async (json, filename) => {
	let url: string | undefined;
	try {
		url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = filename;
		document.body.append(anchor);
		try {
			anchor.click();
		} finally {
			anchor.remove();
		}
		// משאירים לדפדפן זמן להתחיל לקרוא את ה-Blob לפני ביטול הכתובת.
		const downloadedUrl = url;
		setTimeout(() => URL.revokeObjectURL(downloadedUrl), 60_000);
		return ok(undefined);
	} catch (cause) {
		if (url) URL.revokeObjectURL(url);
		return err({ kind: 'download', detail: String(cause) });
	}
};

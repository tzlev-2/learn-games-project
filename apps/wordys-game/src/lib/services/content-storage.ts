import { err, ok, type Result } from 'learn-booster-kit';
import { SELECTION_PREFIX, SHELVES_KEY, type ContentError } from './content-transfer';

import { readImage, WORDS_KEY } from '../migrations/readers';
import { decodeLocal, encodeLocal } from '../migrations/local-content';
import { createImageStorage, IMAGES_STORE, type ImageRecord } from '../content/image-storage';
export { IMAGES_DB, IMAGES_STORE } from '../content/image-storage';
export type StoredImage = ImageRecord;
export interface ContentSnapshot {
	local: Record<string, string>;
	images: StoredImage[];
}
export interface ContentStorage {
	read(): Promise<Result<ContentSnapshot, ContentError>>;
	replace(next: ContentSnapshot, previous: ContentSnapshot): Promise<Result<void, ContentError>>;
}

/** קורא רק מפתחות תוכן, כולל בחירות שאינן מופיעות כרגע במסך. */
function readLocal(storage: Storage): Record<string, string> {
	const entries: [string, string][] = [];
	for (let index = 0; index < storage.length; index++) {
		const key = storage.key(index);
		if (key && (key === SHELVES_KEY || key.startsWith(SELECTION_PREFIX))) {
			const value = storage.getItem(key);
			if (value !== null) entries.push([key, value]);
		}
	}
	if (!entries.some(([key]) => key === SHELVES_KEY)) {
		const words = storage.getItem(WORDS_KEY);
		if (words !== null) entries.push([WORDS_KEY, words]);
	}
	return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
}

/** מחליף מפתחות תוכן בלבד, בלי לגעת בפרופילים או בהגדרות. */
function writeLocal(storage: Storage, next: Record<string, string>, restoring = false): void {
	const previous = readLocal(storage);
	if (restoring) {
		// מפנים ערכים חדשים/גדולים לפני שחזור, כדי לא לחסום אותו במכסה שהתמלאה.
		for (const [key, value] of Object.entries(previous))
			if (key !== WORDS_KEY && next[key] !== value) storage.removeItem(key);
	}
	// כתיבה לפני הסרה שומרת את רוב המקור גם במקרה של מכסה מלאה.
	for (const [key, value] of Object.entries(next))
		if (key !== WORDS_KEY && previous[key] !== value) storage.setItem(key, value);
	for (const key of Object.keys(previous))
		if (key !== WORDS_KEY && !Object.hasOwn(next, key)) storage.removeItem(key);
}

/** גבול האחסון המקומי: קריאה עם כשל מפורש. */
export function readContentLocal(storage: Storage): Result<Record<string, string>, ContentError> {
	try {
		const values = readLocal(storage);
		const decoded = decodeLocal(values);
		return decoded.isErr() ? err({ kind: 'validation', detail: decoded.error }) : ok(values);
	} catch (cause) {
		return err({ kind: 'read', detail: String(cause) });
	}
}

/** מחליף תוכן מקומי ומחזיר את הערכים המקוריים במקרה של כשל חלקי. */
export function replaceContentLocal(
	storage: Storage,
	next: Record<string, string>
): Result<void, ContentError> {
	let previous: Record<string, string>;
	try {
		previous = readLocal(storage);
	} catch (cause) {
		return err({ kind: 'read', detail: String(cause) });
	}
	try {
		const decoded = decodeLocal(next);
		if (decoded.isErr() || decodeLocal(previous).isErr()) return err({ kind: 'validation' });
		writeLocal(storage, encodeLocal(decoded.value));
		return ok(undefined);
	} catch (cause) {
		try {
			writeLocal(storage, previous, true);
		} catch (rollback) {
			return err({ kind: 'rollback', detail: String(rollback) });
		}
		return err({ kind: 'write', detail: String(cause) });
	}
}

function decodeImages(input: unknown): StoredImage[] | null {
	if (!Array.isArray(input)) return null;
	const images: StoredImage[] = [];
	const ids = new Set<string>();
	for (const raw of input) {
		const image = readImage(raw);
		if (!image.ok || ids.has(image.value.id)) return null;
		ids.add(image.value.id);
		images.push(image.value);
	}
	return images;
}

/** מתאם הדפדפן: החלפת תמונות בטרנזקציה אחת וגלגול מפתחות חזרה אם היא נכשלת. */
export function createBrowserContentStorage(storage: Storage, factory: IDBFactory): ContentStorage {
	return {
		async read() {
			let db: IDBDatabase | undefined;
			try {
				const opened = await createImageStorage(() => factory).open();
				if (opened.isErr()) return err({ kind: 'read', detail: opened.error.reason });
				db = opened.value;
				const images = await new Promise<StoredImage[]>((resolve, reject) => {
					const tx = db!.transaction(IMAGES_STORE, 'readonly');
					const request = tx.objectStore(IMAGES_STORE).getAll();
					tx.oncomplete = () => {
						const decoded = decodeImages(request.result);
						if (decoded) resolve(decoded);
						else reject(new Error('Invalid stored image'));
					};
					tx.onabort = () => reject(tx.error);
				});
				return readContentLocal(storage).map((local) => ({ local, images }));
			} catch (cause) {
				return err({ kind: 'read', detail: String(cause) });
			} finally {
				db?.close();
			}
		},
		async replace(next, previous) {
			const decoded = decodeLocal(next.local);
			const images = decodeImages(next.images);
			if (decoded.isErr() || !images || decodeLocal(previous.local).isErr())
				return err({ kind: 'validation' });
			const local = encodeLocal(decoded.value);
			let db: IDBDatabase | undefined;
			try {
				const opened = await createImageStorage(() => factory).open();
				if (opened.isErr()) return err({ kind: 'read', detail: opened.error.reason });
				db = opened.value;
				return await new Promise<Result<void, ContentError>>((resolve) => {
					const tx = db!.transaction(IMAGES_STORE, 'readwrite');
					const store = tx.objectStore(IMAGES_STORE);
					let localTouched = false;
					let failure: ContentError = { kind: 'write' };
					// בדיקה בתוך הטרנזקציה מונעת דריסת עריכה שאירעה בזמן הורדת הגיבוי.
					const current = store.getAll();
					current.onsuccess = () => {
						try {
							if (
								JSON.stringify(readLocal(storage)) !== JSON.stringify(previous.local) ||
								!decodeImages(current.result) ||
								current.result.length !== previous.images.length ||
								current.result.some(
									(image) =>
										!previous.images.some(
											(old) =>
												old.id === image.id &&
												old.savedAt === image.savedAt &&
												old.blob.size === image.blob.size &&
												old.blob.type === image.blob.type
										)
								)
							) {
								failure = { kind: 'changed' };
								tx.abort();
								return;
							}
							store.clear();
							for (const image of images) store.put(image);
							// הסמן נקרא אחרי כל put, בעוד הטרנזקציה עדיין פעילה וניתנת לביטול.
							const barrier = store.getAllKeys();
							barrier.onsuccess = () => {
								try {
									if (JSON.stringify(readLocal(storage)) !== JSON.stringify(previous.local)) {
										failure = { kind: 'changed' };
										tx.abort();
										return;
									}
									localTouched = true;
									writeLocal(storage, local);
								} catch (cause) {
									failure = { kind: 'write', detail: String(cause) };
									tx.abort();
								}
							};
						} catch (cause) {
							failure = { kind: 'write', detail: String(cause) };
							tx.abort();
						}
					};
					tx.oncomplete = () => resolve(ok(undefined));
					tx.onabort = () => {
						try {
							if (localTouched) writeLocal(storage, previous.local, true);
						} catch (cause) {
							failure = { kind: 'rollback', detail: String(cause) };
						}
						resolve(err(failure));
					};
				});
			} catch (cause) {
				return err({ kind: 'write', detail: String(cause) });
			} finally {
				db?.close();
			}
		}
	};
}

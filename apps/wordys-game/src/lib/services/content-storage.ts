import { err, ok, type Result } from 'learn-booster-kit';
import { SELECTION_PREFIX, SHELVES_KEY, type ContentError } from './content-transfer';

export const IMAGES_DB = 'wordys-game-images';
export const IMAGES_STORE = 'cards';
export interface StoredImage {
	id: string;
	blob: Blob;
	savedAt: number;
}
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
	return Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
}

/** מחליף מפתחות תוכן בלבד, בלי לגעת בפרופילים או בהגדרות. */
function writeLocal(storage: Storage, next: Record<string, string>, restoring = false): void {
	const previous = readLocal(storage);
	if (restoring) {
		// מפנים ערכים חדשים/גדולים לפני שחזור, כדי לא לחסום אותו במכסה שהתמלאה.
		for (const [key, value] of Object.entries(previous))
			if (next[key] !== value) storage.removeItem(key);
	}
	// כתיבה לפני הסרה שומרת את רוב המקור גם במקרה של מכסה מלאה.
	for (const [key, value] of Object.entries(next))
		if (previous[key] !== value) storage.setItem(key, value);
	for (const key of Object.keys(previous)) if (!Object.hasOwn(next, key)) storage.removeItem(key);
}

/** גבול האחסון המקומי: קריאה עם כשל מפורש. */
export function readContentLocal(storage: Storage): Result<Record<string, string>, ContentError> {
	try {
		return ok(readLocal(storage));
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
		writeLocal(storage, next);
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

function openImages(factory: IDBFactory): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		let blocked = false;
		const request = factory.open(IMAGES_DB, 1);
		request.onupgradeneeded = () => {
			if (!request.result.objectStoreNames.contains(IMAGES_STORE))
				request.result.createObjectStore(IMAGES_STORE, { keyPath: 'id' });
		};
		request.onerror = () => reject(request.error);
		request.onblocked = () => {
			blocked = true;
			reject(new Error('IndexedDB blocked'));
		};
		request.onsuccess = () => {
			if (blocked) request.result.close();
			else resolve(request.result);
		};
	});
}

function validStoredImages(input: unknown): input is StoredImage[] {
	return (
		Array.isArray(input) &&
		input.every(
			(entry: unknown) =>
				typeof entry === 'object' &&
				entry !== null &&
				'id' in entry &&
				typeof entry.id === 'string' &&
				'blob' in entry &&
				entry.blob instanceof Blob &&
				'savedAt' in entry &&
				typeof entry.savedAt === 'number' &&
				Number.isSafeInteger(entry.savedAt) &&
				entry.savedAt >= 0
		)
	);
}

/** מתאם הדפדפן: החלפת תמונות בטרנזקציה אחת וגלגול מפתחות חזרה אם היא נכשלת. */
export function createBrowserContentStorage(storage: Storage, factory: IDBFactory): ContentStorage {
	return {
		async read() {
			let db: IDBDatabase | undefined;
			try {
				db = await openImages(factory);
				const images = await new Promise<StoredImage[]>((resolve, reject) => {
					const tx = db!.transaction(IMAGES_STORE, 'readonly');
					const request = tx.objectStore(IMAGES_STORE).getAll();
					tx.oncomplete = () =>
						validStoredImages(request.result)
							? resolve(request.result)
							: reject(new Error('Invalid stored image'));
					tx.onabort = () => reject(tx.error);
				});
				return ok({ local: readLocal(storage), images });
			} catch (cause) {
				return err({ kind: 'read', detail: String(cause) });
			} finally {
				db?.close();
			}
		},
		async replace(next, previous) {
			let db: IDBDatabase | undefined;
			try {
				db = await openImages(factory);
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
								!validStoredImages(current.result) ||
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
							for (const image of next.images) store.put(image);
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
									writeLocal(storage, next.local);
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

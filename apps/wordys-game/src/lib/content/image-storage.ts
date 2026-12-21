import { err, ok, type Result } from 'learn-booster-kit';
import { readImage } from '../migrations/readers';
import { ImageV1 } from '../migrations/schemas/image-v1';

export const IMAGES_DB = 'wordys-game-images';
export const IMAGES_STORE = 'cards';
export const IMAGES_DB_VERSION = 1;

export interface ImageStorageError {
	kind: 'image-storage';
	operation: 'open' | 'read' | 'write';
	reason: 'unavailable' | 'blocked' | 'request' | 'abort' | 'invalid-record' | 'future';
	cause?: unknown;
	id?: string;
}
export type ImageRecord = typeof ImageV1.infer;
export interface ImageWrite {
	id: string;
	blob: Blob | null;
}

/** חיבור IndexedDB יחיד עם תוצאות אמיתיות, כולל כשל אחרי request success. */
export function createImageStorage(
	factory: () => IDBFactory | undefined,
	now: () => number = Date.now
) {
	let opening: Promise<Result<IDBDatabase, ImageStorageError>> | null = null;
	async function open(): Promise<Result<IDBDatabase, ImageStorageError>> {
		if (opening) return opening;
		opening = new Promise((resolve) => {
			let settled = false;
			const finish = (result: Result<IDBDatabase, ImageStorageError>) => {
				if (!settled) {
					settled = true;
					resolve(result);
				}
			};
			try {
				const idb = factory();
				if (!idb) {
					finish(err({ kind: 'image-storage', operation: 'open', reason: 'unavailable' }));
					return;
				}
				const request = idb.open(IMAGES_DB, IMAGES_DB_VERSION);
				request.onupgradeneeded = (event) => {
					if (event.oldVersion !== 0 || settled) {
						request.transaction?.abort();
						return;
					}
					if (!request.result.objectStoreNames.contains(IMAGES_STORE))
						request.result.createObjectStore(IMAGES_STORE, { keyPath: 'id' });
				};
				request.onblocked = () =>
					finish(err({ kind: 'image-storage', operation: 'open', reason: 'blocked' }));
				request.onerror = () =>
					finish(
						err({
							kind: 'image-storage',
							operation: 'open',
							reason: request.error?.name === 'VersionError' ? 'future' : 'request',
							cause: request.error
						})
					);
				request.onsuccess = () => {
					if (settled) {
						request.result.close();
						return;
					}
					try {
						const store = request.result
							.transaction(IMAGES_STORE, 'readonly')
							.objectStore(IMAGES_STORE);
						if (store.keyPath !== 'id' || store.autoIncrement) {
							request.result.close();
							finish(err({ kind: 'image-storage', operation: 'open', reason: 'invalid-record' }));
							return;
						}
					} catch (cause) {
						request.result.close();
						finish(
							err({ kind: 'image-storage', operation: 'open', reason: 'invalid-record', cause })
						);
						return;
					}
					request.result.onversionchange = () => {
						request.result.close();
						opening = null;
					};
					finish(ok(request.result));
				};
			} catch (cause) {
				finish(err({ kind: 'image-storage', operation: 'open', reason: 'unavailable', cause }));
			}
		});
		const result = await opening;
		if (result.isErr()) opening = null;
		return result;
	}
	async function readMany(
		ids: readonly string[]
	): Promise<Result<Map<string, Blob | null>, ImageStorageError>> {
		const connection = await open();
		if (connection.isErr()) return err(connection.error);
		return new Promise((resolve) => {
			let settled = false;
			const finish = (result: Result<Map<string, Blob | null>, ImageStorageError>) => {
				if (!settled) {
					settled = true;
					resolve(result);
				}
			};
			let active: IDBTransaction | undefined;
			try {
				const transaction = connection.value.transaction(IMAGES_STORE, 'readonly');
				active = transaction;
				const values = new Map<string, Blob | null>();
				let failure: ImageStorageError | null = null;
				transaction.oncomplete = () => finish(failure ? err(failure) : ok(values));
				transaction.onabort = () =>
					finish(
						err(
							failure ?? {
								kind: 'image-storage',
								operation: 'read',
								reason: 'abort',
								cause: transaction.error
							}
						)
					);
				transaction.onerror = () => {
					failure ??= {
						kind: 'image-storage',
						operation: 'read',
						reason: 'request',
						cause: transaction.error
					};
				};
				for (const id of new Set(ids)) {
					const request = transaction.objectStore(IMAGES_STORE).get(id);
					request.onsuccess = () => {
						const value: unknown = request.result;
						if (value === undefined) {
							values.set(id, null);
							return;
						}
						const parsed = readImage(value);
						if (!parsed.ok || parsed.value.id !== id) {
							failure = {
								kind: 'image-storage',
								operation: 'read',
								reason: !parsed.ok && parsed.reason === 'future' ? 'future' : 'invalid-record',
								id
							};
							transaction.abort();
							return;
						}
						values.set(id, parsed.value.blob);
					};
					request.onerror = () => {
						failure = {
							kind: 'image-storage',
							operation: 'read',
							reason: request.error?.name === 'VersionError' ? 'future' : 'request',
							cause: request.error,
							id
						};
					};
				}
			} catch (cause) {
				const failure: ImageStorageError = {
					kind: 'image-storage',
					operation: 'read',
					reason: 'request',
					cause
				};
				if (!active) {
					finish(err(failure));
					return;
				}
				active.onabort = () => finish(err(failure));
				try {
					active.abort();
				} catch {
					finish(err(failure));
				}
			}
		});
	}
	async function writeMany(
		writes: readonly ImageWrite[]
	): Promise<Result<void, ImageStorageError>> {
		const connection = await open();
		if (connection.isErr()) return err(connection.error);
		return new Promise((resolve) => {
			let settled = false;
			const finish = (result: Result<void, ImageStorageError>) => {
				if (!settled) {
					settled = true;
					resolve(result);
				}
			};
			let active: IDBTransaction | undefined;
			try {
				const transaction = connection.value.transaction(IMAGES_STORE, 'readwrite');
				active = transaction;
				let failure: ImageStorageError | null = null;
				transaction.oncomplete = () => finish(failure ? err(failure) : ok(undefined));
				transaction.onabort = () =>
					finish(
						err(
							failure ?? {
								kind: 'image-storage',
								operation: 'write',
								reason: 'abort',
								cause: transaction.error
							}
						)
					);
				transaction.onerror = () => {
					failure ??= {
						kind: 'image-storage',
						operation: 'write',
						reason: 'request',
						cause: transaction.error
					};
				};
				// קריאת המקור והכתיבה באותה עסקה, גם במחיקה. בודקים את כל האצווה לפני הכתיבה הראשונה.
				const store = transaction.objectStore(IMAGES_STORE);
				const requests = writes.map(({ id }) => store.get(id));
				const records = writes.map(({ id, blob }) =>
					blob === null ? null : { schemaVersion: 1, id, blob, savedAt: now() }
				);
				let remaining = requests.length;
				requests.forEach((request, index) => {
					const id = writes[index].id;
					request.onsuccess = () => {
						if (failure) return;
						const record = records[index];
						const existing = request.result === undefined ? null : readImage(request.result);
						if (
							!id ||
							(existing && (!existing.ok || existing.value.id !== id)) ||
							(record !== null && !ImageV1.allows(record))
						) {
							failure = {
								kind: 'image-storage',
								operation: 'write',
								reason:
									existing && !existing.ok && existing.reason === 'future'
										? 'future'
										: 'invalid-record',
								id
							};
							transaction.abort();
							return;
						}
						if (--remaining !== 0) return;
						try {
							records.forEach((value, i) =>
								value === null ? store.delete(writes[i].id) : store.put(value)
							);
						} catch (cause) {
							failure = { kind: 'image-storage', operation: 'write', reason: 'request', cause };
							transaction.abort();
						}
					};
				});
			} catch (cause) {
				const failure: ImageStorageError = {
					kind: 'image-storage',
					operation: 'write',
					reason: 'request',
					cause
				};
				if (!active) {
					finish(err(failure));
					return;
				}
				active.onabort = () => finish(err(failure));
				try {
					active.abort();
				} catch {
					finish(err(failure));
				}
			}
		});
	}
	async function load(id: string): Promise<Result<Blob | null, ImageStorageError>> {
		const result = await readMany([id]);
		return result.map((values) => values.get(id) ?? null);
	}
	return {
		open,
		readMany,
		writeMany,
		load,
		save: (id: string, blob: Blob) => writeMany([{ id, blob }]),
		remove: (id: string) => writeMany([{ id, blob: null }])
	};
}

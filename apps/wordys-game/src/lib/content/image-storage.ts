import { type } from 'arktype';
import { err, ok, type Result } from 'learn-booster-kit';

export interface ImageStorageError {
	kind: 'image-storage';
	operation: 'open' | 'read' | 'write';
	reason: 'unavailable' | 'blocked' | 'request' | 'abort' | 'invalid-record';
	cause?: unknown;
	id?: string;
}
const RecordSchema = type({ id: 'string > 0', blob: type.instanceOf(Blob), savedAt: 'number' });
export type ImageRecord = typeof RecordSchema.infer;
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
				const request = idb.open('wordys-game-images', 1);
				request.onupgradeneeded = () => {
					if (!request.result.objectStoreNames.contains('cards'))
						request.result.createObjectStore('cards', { keyPath: 'id' });
				};
				request.onblocked = () =>
					finish(err({ kind: 'image-storage', operation: 'open', reason: 'blocked' }));
				request.onerror = () =>
					finish(
						err({
							kind: 'image-storage',
							operation: 'open',
							reason: 'request',
							cause: request.error
						})
					);
				request.onsuccess = () => {
					if (settled) {
						request.result.close();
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
				const transaction = connection.value.transaction('cards', 'readonly');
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
					const request = transaction.objectStore('cards').get(id);
					request.onsuccess = () => {
						const value: unknown = request.result;
						if (value === undefined) {
							values.set(id, null);
							return;
						}
						const parsed = RecordSchema(value);
						if (
							parsed instanceof type.errors ||
							parsed.id !== id ||
							!Number.isFinite(parsed.savedAt)
						) {
							failure = { kind: 'image-storage', operation: 'read', reason: 'invalid-record', id };
							transaction.abort();
							return;
						}
						values.set(id, parsed.blob);
					};
					request.onerror = () => {
						failure = {
							kind: 'image-storage',
							operation: 'read',
							reason: 'request',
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
				const transaction = connection.value.transaction('cards', 'readwrite');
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
				for (const write of writes) {
					const store = transaction.objectStore('cards');
					const request =
						write.blob === null
							? store.delete(write.id)
							: store.put({ id: write.id, blob: write.blob, savedAt: now() });
					request.onerror = () => {
						failure = {
							kind: 'image-storage',
							operation: 'write',
							reason: 'request',
							id: write.id,
							cause: request.error
						};
					};
				}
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

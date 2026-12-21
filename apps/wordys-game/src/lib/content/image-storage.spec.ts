import { describe, expect, it } from 'vitest';
import { createImageStorage } from './image-storage';

/** הדמיה של סדר אירועי הדפדפן, ולא המרה של נתון חיצוני לטיפוס. */
function idbHarness(record: unknown, abortAfterRequest = false) {
	const writes: unknown[] = [];
	const makeRequest = () => ({
		result: record,
		error: null,
		onsuccess: null as (() => void) | null,
		onerror: null as (() => void) | null
	});
	const connection = {
		onversionchange: null,
		close() {},
		transaction() {
			const requests: ReturnType<typeof makeRequest>[] = [];
			let aborted = false;
			const transaction = {
				error: null,
				oncomplete: null as (() => void) | null,
				onabort: null as (() => void) | null,
				onerror: null as (() => void) | null,
				abort() {
					aborted = true;
				},
				objectStore() {
					return {
						keyPath: 'id',
						get() {
							const request = makeRequest();
							requests.push(request);
							return request;
						},
						put(value: unknown) {
							writes.push(value);
							const request = makeRequest();
							requests.push(request);
							return request;
						},
						delete(id: string) {
							writes.push(id);
							const request = makeRequest();
							requests.push(request);
							return request;
						}
					};
				}
			};
			queueMicrotask(() => {
				for (const request of requests) request.onsuccess?.();
				if (aborted || abortAfterRequest) transaction.onabort?.();
				else transaction.oncomplete?.();
			});
			return transaction;
		}
	};
	const factory = {
		open() {
			const request = {
				result: connection,
				onupgradeneeded: null,
				onblocked: null,
				onerror: null,
				onsuccess: null as (() => void) | null
			};
			queueMicrotask(() => request.onsuccess?.());
			return request;
		}
	};
	return { factory: factory as unknown as IDBFactory, writes };
}

describe('IDB transaction outcomes', () => {
	it('does not return successful read or write before a later transaction abort', async () => {
		const harness = idbHarness({ id: 'a', blob: new Blob(['x']), savedAt: 1 }, true);
		const storage = createImageStorage(() => harness.factory);
		expect((await storage.load('a'))._unsafeUnwrapErr()).toMatchObject({ reason: 'abort' });
		expect((await storage.save('a', new Blob(['x'])))._unsafeUnwrapErr()).toMatchObject({
			reason: 'abort'
		});
	});
	it('distinguishes no record, invalid record, unavailable and committed records', async () => {
		const absent = createImageStorage(() => idbHarness(undefined).factory);
		expect((await absent.load('a'))._unsafeUnwrap()).toBeNull();
		const malformed = idbHarness({ id: 'a', blob: 'forged', savedAt: 1 });
		expect(
			(await createImageStorage(() => malformed.factory).load('a'))._unsafeUnwrapErr()
		).toMatchObject({ reason: 'invalid-record' });
		expect(malformed.writes).toEqual([]);
		expect((await createImageStorage(() => undefined).load('a'))._unsafeUnwrapErr()).toMatchObject({
			reason: 'unavailable'
		});
		const blob = new Blob([new Uint8Array([0, 255, 17])], { type: 'image/png' });
		const valid = createImageStorage(() => idbHarness({ id: 'a', blob, savedAt: 1 }).factory);
		// המרה עובדת על עותק מובנה, כפי שקורה גם בקריאה מ־IndexedDB בדפדפן.
		const loaded = (await valid.load('a'))._unsafeUnwrap();
		expect(loaded).toBeInstanceOf(Blob);
		expect(loaded?.type).toBe(blob.type);
		expect(await loaded?.arrayBuffer()).toEqual(await blob.arrayBuffer());
	});
	it('commits batched deletes as one transaction result', async () => {
		const harness = idbHarness(undefined);
		const result = await createImageStorage(() => harness.factory).writeMany([
			{ id: 'a', blob: null },
			{ id: 'b', blob: null }
		]);
		expect(result.isOk()).toBe(true);
		expect(harness.writes).toEqual(['a', 'b']);
	});
});

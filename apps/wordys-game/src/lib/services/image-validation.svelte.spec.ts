import { describe, expect, it, vi } from 'vitest';
import { ok } from 'learn-booster-kit';
import { decodeImage, validateImageFacts } from './image-validation';
import { cardImageStore, imageStorage } from './card-images.svelte';
import type { ImageStorageError } from '$lib/content/image-storage';
import type { Result } from 'learn-booster-kit';

const png = () =>
	new Blob(
		[
			Uint8Array.from(
				atob(
					'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg=='
				),
				(char) => char.charCodeAt(0)
			)
		],
		{ type: 'image/png' }
	);
describe('browser image decode and resource ownership', () => {
	it('rejects a forged PNG despite matching MIME and accepts a decoded image', async () => {
		expect(
			(await decodeImage(new File(['not a png'], 'invalid.png', { type: 'image/png' }))).isErr()
		).toBe(true);
		expect((await decodeImage(png()))._unsafeUnwrap()).toEqual({ width: 1, height: 1 });
		expect(validateImageFacts({ width: 0, height: 10 }).isErr()).toBe(true);
	});
	it('waits for a native IndexedDB transaction abort after successful put request', async () => {
		const connection = (await imageStorage.open())._unsafeUnwrap();
		const originalTransaction = connection.transaction.bind(connection);
		const spy = vi.spyOn(connection, 'transaction').mockImplementation((stores, mode, options) => {
			const transaction = originalTransaction(stores, mode, options);
			if (mode === 'readwrite') {
				const store = transaction.objectStore('cards');
				const put = store.put.bind(store);
				store.put = (value: unknown, key?: IDBValidKey) => {
					const request = put(value, key);
					request.addEventListener('success', () => transaction.abort());
					return request;
				};
			}
			return transaction;
		});
		const id = crypto.randomUUID();
		try {
			expect((await imageStorage.save(id, png()))._unsafeUnwrapErr()).toMatchObject({
				reason: 'abort'
			});
		} finally {
			spy.mockRestore();
		}
		expect((await imageStorage.load(id))._unsafeUnwrap()).toBeNull();
	});
	it('revokes every temporary decoder URL including cancelled selections', async () => {
		const create = vi.spyOn(URL, 'createObjectURL');
		const revoke = vi.spyOn(URL, 'revokeObjectURL');
		const cancellation = new AbortController();
		const result = decodeImage(png(), cancellation.signal);
		cancellation.abort();
		expect((await result)._unsafeUnwrapErr()).toMatchObject({ reason: 'cancelled' });
		expect(revoke).toHaveBeenCalledWith(create.mock.results[0].value);
		create.mockRestore();
		revoke.mockRestore();
	});
	it('does not let a stale IDB load overwrite a committed replacement image', async () => {
		let resolveRead!: (result: Result<Blob | null, ImageStorageError>) => void;
		const read = vi.spyOn(imageStorage, 'load').mockImplementation(
			() =>
				new Promise((resolve) => {
					resolveRead = resolve;
				})
		);
		const id = crypto.randomUUID();
		const loading = cardImageStore.ensure(id, null);
		cardImageStore.publish([{ id, blob: png() }]);
		const replacement = cardImageStore.state(id);
		resolveRead(ok(png()));
		expect(await loading).toEqual(replacement);
		expect(cardImageStore.state(id)).toEqual(replacement);
		const revoke = vi.spyOn(URL, 'revokeObjectURL');
		cardImageStore.retry(id);
		if (replacement.status === 'ready') expect(revoke).toHaveBeenCalledWith(replacement.url);
		read.mockRestore();
		revoke.mockRestore();
	});
});

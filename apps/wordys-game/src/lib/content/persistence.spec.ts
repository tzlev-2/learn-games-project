import { describe, expect, it } from 'vitest';
import { createContentPersistence, SHELVES_KEY, type StoragePort } from './persistence';
import type { Shelf } from './content-model';
const defaults: Shelf[] = [{ id: 's', name: 'S', boxes: [] }];
function memory(initial: string | null = null) {
	const values = new Map<string, string>(initial === null ? [] : [[SHELVES_KEY, initial]]);
	let failKey = '';
	const port: StoragePort = {
		getItem: (key) => values.get(key) ?? null,
		setItem(key, value) {
			if (key === failKey) throw new Error('quota');
			values.set(key, value);
		}
	};
	return { values, port, fail: (key: string) => (failKey = key) };
}
describe('metadata persistence', () => {
	it('does not publish failed writes and detects another tab by raw snapshot', () => {
		const storage = memory();
		const content = createContentPersistence(() => storage.port, defaults);
		const first = content.load()._unsafeUnwrap();
		storage.fail(SHELVES_KEY);
		expect(content.commit([], first).isErr()).toBe(true);
		expect(content.snapshot()).toEqual(first);
		storage.fail('');
		storage.values.set(SHELVES_KEY, 'external');
		expect(content.commit([], first)._unsafeUnwrapErr()).toMatchObject({ kind: 'conflict' });
		expect(storage.values.get(SHELVES_KEY)).toBe('external');
	});
	it('keeps corrupt and future raw data and refuses implicit overwrite', () => {
		for (const raw of ['{broken', '{"schemaVersion":50}', 'null']) {
			const storage = memory(raw);
			const content = createContentPersistence(() => storage.port, defaults);
			expect(content.load().isErr()).toBe(true);
			expect(content.commit([], content.snapshot()).isErr()).toBe(true);
			expect(storage.values.get(SHELVES_KEY)).toBe(raw);
		}
	});
	it('backs up migration raw before writing and does not migrate if backup fails', () => {
		const raw = JSON.stringify([{ ...defaults[0], coverBoxId: 'gone' }]);
		const storage = memory(raw);
		storage.fail(`${SHELVES_KEY}_backup`);
		const content = createContentPersistence(() => storage.port, defaults);
		expect(content.load()._unsafeUnwrapErr()).toMatchObject({
			kind: 'storage',
			operation: 'backup'
		});
		expect(storage.values.get(SHELVES_KEY)).toBe(raw);
		storage.fail('');
		const snapshot = content.load()._unsafeUnwrap();
		expect(storage.values.get(`${SHELVES_KEY}_backup`)).toBe(raw);
		expect(snapshot.shelves[0].coverBoxId).toBeUndefined();
		expect(content.load()._unsafeUnwrap().raw).toBe(snapshot.raw);
	});
	it('handles storage access denial and missing key without an eager write', () => {
		const denied = createContentPersistence(() => {
			throw new Error('security');
		}, defaults);
		expect(denied.load()._unsafeUnwrapErr()).toMatchObject({ kind: 'storage', operation: 'read' });
		const storage = memory();
		const content = createContentPersistence(() => storage.port, defaults);
		content.load()._unsafeUnwrap().shelves[0].name = 'changed';
		expect(storage.values.has(SHELVES_KEY)).toBe(false);
		expect(defaults[0].name).toBe('S');
		expect(content.snapshot().shelves[0].name).toBe('S');
	});
});

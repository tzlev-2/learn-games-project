import { describe, it, expect } from 'vitest';
import {
	createSettingsStore,
	SETTINGS_STORAGE_KEY,
	SETTINGS_BACKUP_KEY,
	type SettingsStorage
} from './settings.svelte';
import { DEFAULT_SETTINGS } from './settings-schema';
function memory(raw: string | null = null) {
	const values = new Map<string, string>(raw === null ? [] : [[SETTINGS_STORAGE_KEY, raw]]);
	const storage: SettingsStorage = {
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => {
			values.set(key, value);
		}
	};
	return { storage, values };
}
describe('settings durable boundaries A05/A06', () => {
	it('backs up original data before migration and preserves legacy fields', () => {
		const raw = JSON.stringify({
			schemaVersion: 4,
			beginnerMode: true,
			hintDuration: -1,
			custom: 'kept',
			wordsPerBooster: 3
		});
		const { storage, values } = memory(raw);
		const writes: string[] = [];
		const store = createSettingsStore();
		const loaded = store.load({
			...storage,
			setItem(key, value) {
				writes.push(key);
				storage.setItem(key, value);
			}
		});
		expect(loaded.isOk()).toBe(true);
		expect(writes).toEqual([SETTINGS_BACKUP_KEY, SETTINGS_STORAGE_KEY]);
		expect(values.get(SETTINGS_BACKUP_KEY)).toBe(raw);
		expect(JSON.parse(values.get(SETTINGS_STORAGE_KEY)!)).toMatchObject({
			beginnerMode: true,
			hintDuration: 1500,
			custom: 'kept',
			wordsPerBooster: 3
		});
	});
	it('blocks migration overwrite when the backup cannot be persisted', () => {
		const raw = JSON.stringify({ schemaVersion: 2, beginnerMode: true });
		const { storage, values } = memory(raw);
		const store = createSettingsStore();
		const loaded = store.load({
			...storage,
			setItem(key, value) {
				if (key === SETTINGS_BACKUP_KEY) throw new Error('quota');
				storage.setItem(key, value);
			}
		});
		expect(loaded.isErr()).toBe(true);
		expect(store.readOnly).toBe(true);
		expect(values.get(SETTINGS_STORAGE_KEY)).toBe(raw);
		expect(store.set('beginnerMode', false).isErr()).toBe(true);
	});
	it.each(['{broken', '{"schemaVersion":6,"beginnerMode":true}', '[]'])(
		'keeps unrecoverable raw without autosave %s',
		(raw) => {
			const { storage, values } = memory(raw);
			const store = createSettingsStore();
			expect(store.load(storage).isErr()).toBe(true);
			expect(store.set('beginnerMode', true).isErr()).toBe(true);
			expect(values.get(SETTINGS_STORAGE_KEY)).toBe(raw);
		}
	);
	it('does not publish failed writes, invalid drafts or cross-tab overwrites', () => {
		const { storage, values } = memory(JSON.stringify(DEFAULT_SETTINGS));
		let fail = false;
		const store = createSettingsStore();
		store.load({
			...storage,
			setItem(key, value) {
				if (fail) throw new Error('security');
				storage.setItem(key, value);
			}
		});
		expect(store.set('hintDuration', -1).isErr()).toBe(true);
		expect(store.hintDuration).toBe(1500);
		fail = true;
		expect(store.set('beginnerMode', true).isErr()).toBe(true);
		expect(store.beginnerMode).toBe(false);
		fail = false;
		values.set(SETTINGS_STORAGE_KEY, 'other-tab');
		expect(store.set('beginnerMode', true).isErr()).toBe(true);
		expect(values.get(SETTINGS_STORAGE_KEY)).toBe('other-tab');
	});
});

describe('unavailable storage', () => {
	it('shows recovery when localStorage cannot be read and never writes defaults', () => {
		let writes = 0;
		const store = createSettingsStore();
		const result = store.load({
			getItem() {
				throw new Error('security');
			},
			setItem() {
				writes++;
			}
		});
		expect(result.isErr()).toBe(true);
		expect(store.readOnly).toBe(true);
		expect(store.set('beginnerMode', true).isErr()).toBe(true);
		expect(writes).toBe(0);
	});
});

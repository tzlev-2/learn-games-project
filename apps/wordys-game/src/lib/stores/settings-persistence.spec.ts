// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createWordysSettings } from './settings-storage';
import {
	_resetProfilesStateForTesting,
	getProfilesState
} from '../../../../../packages/learn-booster-kit/src/lib/config/profile-manager';
import { DEFAULT_SETTINGS } from './settings-schema';
import { SettingsStore } from './settings.svelte';
const key = 'learn-booster-profiles:v1';
const values = new Map<string, string>();
let fail = false;
const storage = {
	getItem: (key: string) => values.get(key) ?? null,
	setItem: (key: string, value: string) => {
		if (fail) throw new Error('quota');
		values.set(key, value);
	},
	removeItem: (key: string) => {
		values.delete(key);
	}
};
beforeEach(() => {
	values.clear();
	fail = false;
	vi.stubGlobal('localStorage', storage);
	vi.stubGlobal('window', { localStorage: storage });
	_resetProfilesStateForTesting();
});
afterEach(() => {
	vi.unstubAllGlobals();
	_resetProfilesStateForTesting();
});
describe('גבולות שמירת Wordys דרך פרופילים v3 בלבד', () => {
	it('מעביר מסמך v4 למצב הכללי, שומר מורשת ואינו יוצר כותב מקביל', () => {
		values.set(
			'wordys-settings',
			JSON.stringify({
				schemaVersion: 4,
				beginnerMode: true,
				hintDuration: 1500,
				wordsPerBooster: 3,
				custom: 'kept'
			})
		);
		const handle = createWordysSettings();
		expect(handle.get()).toMatchObject({
			schemaVersion: 5,
			beginnerMode: true,
			hintDuration: 1500,
			wordsPerBooster: 3,
			custom: 'kept'
		});
		expect(getProfilesState().schemaVersion).toBe(3);
		expect(values.has('wordys-settings')).toBe(false);
		expect(values.has('learn-booster-config')).toBe(false);
	});
	it('מחזיר כשל, שומר טיוטה בזיכרון לפי חוזה dev ואינו דורס עריכה מטאב אחר', () => {
		const handle = createWordysSettings();
		const facade = new SettingsStore(handle);
		const original = values.get(key);
		fail = true;
		expect(facade.set({ beginnerMode: true }, 'general').isErr()).toBe(true);
		expect(facade.beginnerMode).toBe(true);
		expect(values.get(key)).toBe(original);
		fail = false;
		values.set(key, 'other-tab');
		expect(facade.set({ beginnerMode: true }, 'general').isErr()).toBe(true);
		expect(values.get(key)).toBe('other-tab');
		expect(facade.beginnerMode).toBe(true);
		facade.destroy();
	});
	it('דוחה עריכה פגומה, בלי לתקן אותה כמו נתונים היסטוריים', () => {
		const handle = createWordysSettings();
		const before = values.get(key);
		expect(handle.set({ hintDuration: -1 }, 'general').isErr()).toBe(true);
		expect(handle.get()).toEqual(DEFAULT_SETTINGS);
		expect(values.get(key)).toBe(before);
	});
	it.each(['{broken', '{"schemaVersion":99,"valuable":true}'])(
		'משאיר מקור פרופילים פגום או עתידי ללא דריסה: %s',
		(raw) => {
			values.set(key, raw);
			const handle = createWordysSettings();
			expect(handle.set({ beginnerMode: true }, 'general').isErr()).toBe(true);
			expect(values.get(key)).toBe(raw);
		}
	);
	it('משאיר מקור פרטי אם כתיבת היעד נכשלת, ומנסה שוב לאחר טעינה', () => {
		const raw = JSON.stringify({ ...DEFAULT_SETTINGS, beginnerMode: true });
		values.set('wordys-settings', raw);
		fail = true;
		createWordysSettings();
		expect(values.get('wordys-settings')).toBe(raw);
		fail = false;
		_resetProfilesStateForTesting();
		expect(createWordysSettings().get().beginnerMode).toBe(true);
		expect(values.has('wordys-settings')).toBe(false);
	});
});

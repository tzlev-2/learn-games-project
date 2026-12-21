// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type } from 'arktype';
import { createWordysSettings } from './settings-storage';
import {
	_resetProfilesStateForTesting,
	createProfile,
	getProfilesState,
	setActiveProfile,
	setProfilesUiEnabled
} from '../../../../../packages/learn-booster-kit/src/lib/config/profile-manager';
import { initializeConfig } from '../../../../../packages/learn-booster-kit/src/lib/config/config-manager';
import { getDefaultBoosterConfig } from '../../../../../packages/learn-booster-kit/src/lib/config/default-config';
import { boosterService } from 'learn-booster-kit';
import {
	DEFAULT_SETTINGS,
	WordysSettingsSchema,
	migrateSettings,
	CURRENT_VERSION,
	settingsDefinition
} from './settings-schema';
import { SettingsStore } from './settings.svelte';
import { initializeBooster } from '../services/booster-init';

const STATE_KEY = 'learn-booster-profiles:v1';
const LEGACY_KEY = settingsDefinition.legacyStorageKey;
const gameId = settingsDefinition.gameId;
const values = new Map<string, string>();
const operations: string[] = [];
let rejectedWrite: string | undefined;
let interruptRemoval = false;
const storage = {
	getItem: (key: string) => values.get(key) ?? null,
	setItem(key: string, value: string) {
		operations.push(`set:${key}`);
		if (key === rejectedWrite) throw new Error('quota');
		values.set(key, value);
	},
	removeItem(key: string) {
		operations.push(`remove:${key}`);
		if (key === LEGACY_KEY && interruptRemoval) throw new Error('interrupted removal');
		values.delete(key);
	}
};
const readState = () => JSON.parse(storage.getItem(STATE_KEY)!);

beforeEach(() => {
	values.clear();
	operations.length = 0;
	rejectedWrite = undefined;
	interruptRemoval = false;
	vi.stubGlobal('window', {
		localStorage: storage,
		location: new URL('https://wordys-game.pages.dev/')
	});
	vi.stubGlobal('localStorage', storage);
	_resetProfilesStateForTesting();
});
afterEach(() => {
	vi.restoreAllMocks();
	_resetProfilesStateForTesting();
	vi.unstubAllGlobals();
});

describe('Wordys real settings contract', () => {
	it('preserves active defaults, replaces the obsolete Wordys threshold and returns independent snapshots', () => {
		expect(DEFAULT_SETTINGS).toEqual({
			schemaVersion: CURRENT_VERSION,
			wordDisplayMode: 'letters',
			errorFeedback: true,
			highlightCurrentChar: true,
			cardRepetitions: 2,
			virtualKeyboardMode: 'full',
			boosterEnabled: true,
			autoBoosterLoop: false,
			hintEnabled: true,
			hintDuration: 1500,
			hintCooldown: 0,
			beginnerMode: false,
			speakLetters: false
		});
		const handle = createWordysSettings();
		expect(handle.get()).toEqual(DEFAULT_SETTINGS);
		const snapshot = handle.get();
		snapshot.hintDuration = 100;
		expect(handle.get().hintDuration).toBe(1500);
		expect(storage.getItem(LEGACY_KEY)).toBeNull();
	});

	it.each([0, 1, 2, 3, 4])(
		'migrates legacy version %s before init and preserves false and zero',
		async (schemaVersion) => {
			const raw = {
				schemaVersion,
				showWord: false,
				errorFeedback: false,
				highlightCurrentChar: false,
				cardRepetitions: 0,
				virtualKeyboardMode: 'none',
				boosterEnabled: false,
				wordsPerBooster: 0,
				autoBoosterLoop: false,
				hintEnabled: false,
				hintDuration: 1500,
				hintCooldown: 0,
				beginnerMode: false,
				speakLetters: false
			};
			const original = structuredClone(raw);
			const migrated = migrateSettings(raw);
			expect(raw).toEqual(original);
			storage.setItem(LEGACY_KEY, JSON.stringify(raw));
			for (const key of ['wordys_shelves', 'wordys_selection_food_fruit', 'unrelated'])
				storage.setItem(key, 'keep');
			const handle = createWordysSettings();
			const facade = new SettingsStore(handle);
			const seen: number[] = [];
			const stop = handle.subscribe((next) => seen.push(next.hintDuration));
			expect(handle.get()).toEqual(migrated);
			expect(facade.wordDisplayMode).toBe('hidden');
			expect(facade.boosterEnabled).toBe(false);
			expect(facade.cardRepetitions).toBe(0);
			expect(facade.hintDuration).toBe(1500);
			expect(seen).toEqual([1500]);
			expect(readState().generalGameSettings[gameId]).toEqual({
				schemaVersion: CURRENT_VERSION,
				data: migrated
			});
			expect(storage.getItem(LEGACY_KEY)).toBeNull();
			for (const key of ['wordys_shelves', 'wordys_selection_food_fruit', 'unrelated'])
				expect(storage.getItem(key)).toBe('keep');
			expect(operations.indexOf(`set:${STATE_KEY}`)).toBeLessThan(
				operations.indexOf(`remove:${LEGACY_KEY}`)
			);
			await initializeConfig();
			expect(handle.get()).toEqual(migrated);
			expect(seen).toEqual([1500]);
			facade.destroy();
			stop();
			_resetProfilesStateForTesting();
			expect(createWordysSettings().get()).toEqual(migrated);
		}
	);

	it('keeps showWord mapping, explicit display modes and rejects nullish data without copying content', () => {
		expect(migrateSettings({ showWord: true })).toEqual({ ...DEFAULT_SETTINGS, showWord: true });
		expect(migrateSettings({ wordDisplayMode: 'word', showWord: false })).toEqual({
			...DEFAULT_SETTINGS,
			showWord: false,
			wordDisplayMode: 'word'
		});
		expect(migrateSettings({ errorFeedback: null, hintDuration: null })).toEqual({
			errorFeedback: null,
			hintDuration: null
		});
	});

	it.each([1, 2, 3])(
		'migrates versioned profile entries v%s through the real registry',
		(schemaVersion) => {
			createWordysSettings();
			const state = getProfilesState();
			state.generalGameSettings[gameId] = {
				schemaVersion,
				data: { showWord: false, hintCooldown: 0, boosterEnabled: false }
			};
			storage.setItem(STATE_KEY, JSON.stringify(state));
			_resetProfilesStateForTesting();
			const handle = createWordysSettings();
			expect(handle.get()).toEqual({
				...DEFAULT_SETTINGS,
				wordDisplayMode: 'hidden',
				showWord: false,
				boosterEnabled: false
			});
			expect(readState().generalGameSettings[gameId].schemaVersion).toBe(CURRENT_VERSION);
		}
	);

	it('rejects malformed edits before changing memory or persisted state', () => {
		const handle = createWordysSettings();
		const before = storage.getItem(STATE_KEY);
		for (const patch of [
			{ wordDisplayMode: 'other' },
			{ virtualKeyboardMode: 'other' },
			{ hintDuration: -1 },
			{ cardRepetitions: '2' },
			{ boosterEnabled: 'false' },
			{ hintDuration: Infinity }
		]) {
			expect(WordysSettingsSchema({ ...DEFAULT_SETTINGS, ...patch })).toBeInstanceOf(type.errors);
			expect(handle.set(patch as never, 'general').isErr()).toBe(true);
		}
		expect(handle.get()).toEqual(DEFAULT_SETTINGS);
		expect(storage.getItem(STATE_KEY)).toBe(before);
	});

	it.each([
		'{bad',
		'null',
		'[]',
		'{}',
		'{"foo":"unknown"}',
		'{"hintDuration":-1}',
		'{"schemaVersion":99,"boosterEnabled":false}',
		'{"version":99,"showWord":true}'
	])('refuses invalid legacy data without writing, resetting or removing it: %s', (raw) => {
		storage.setItem(LEGACY_KEY, raw);
		operations.length = 0;
		const handle = createWordysSettings();
		expect(handle.failure).toBeDefined();
		expect(handle.set({ boosterEnabled: false }, 'general').isErr()).toBe(true);
		expect(handle.clearOverride().isErr()).toBe(true);
		expect(storage.getItem(LEGACY_KEY)).toBe(raw);
		expect(operations).toEqual([]);
	});
	it('retains source on quota failure, returns err and retries on reload', () => {
		const raw = JSON.stringify({ hintDuration: 500, boosterEnabled: false });
		storage.setItem(LEGACY_KEY, raw);
		rejectedWrite = STATE_KEY;
		const handle = createWordysSettings();
		expect(handle.get().hintDuration).toBe(500);
		expect(storage.getItem(LEGACY_KEY)).toBe(raw);
		expect(storage.getItem(STATE_KEY)).toBeNull();
		expect(handle.set({ cardRepetitions: 5 }, 'general').isErr()).toBe(true);
		rejectedWrite = undefined;
		_resetProfilesStateForTesting();
		const reloaded = createWordysSettings();
		expect(reloaded.get()).toEqual({
			...DEFAULT_SETTINGS,
			hintDuration: 500,
			boosterEnabled: false
		});
		expect(storage.getItem(LEGACY_KEY)).toBeNull();
	});

	it.each(['general', 'override'])(
		'protects invalid and future %s settings on startup even in an inactive profile',
		(scope) => {
			createWordysSettings();
			const second = createProfile({ name: 'Other' }).id;
			const state = getProfilesState();
			const profile = state.profiles[second];
			expect(second).not.toBe(state.activeProfileId);
			for (const entry of [
				{ schemaVersion: 7, data: DEFAULT_SETTINGS },
				{ schemaVersion: 3, data: { schemaVersion: 9, showWord: true } },
				{ schemaVersion: 5, data: { hintDuration: -1 } },
				{ schemaVersion: 3, data: null }
			]) {
				_resetProfilesStateForTesting();
				if (scope === 'general') state.generalGameSettings[gameId] = entry;
				else profile.gameSettings = { [gameId]: entry };
				const raw = JSON.stringify(state);
				storage.setItem(STATE_KEY, raw);
				operations.length = 0;
				const handle = createWordysSettings();
				expect(handle.failure).toBeDefined();
				expect(handle.set({ boosterEnabled: false }, 'profile').isErr()).toBe(true);
				expect(storage.getItem(STATE_KEY)).toBe(raw);
				expect(operations).toEqual([]);
			}
		}
	);

	it('keeps a newer destination after interruption between write and delete', () => {
		storage.setItem(LEGACY_KEY, JSON.stringify({ cardRepetitions: 5 }));
		interruptRemoval = true;
		const handle = createWordysSettings();
		expect(handle.get().cardRepetitions).toBe(5);
		expect(handle.set({ cardRepetitions: 3 }, 'general').isOk()).toBe(true);
		interruptRemoval = false;
		_resetProfilesStateForTesting();
		expect(createWordysSettings().get().cardRepetitions).toBe(3);
		expect(storage.getItem(LEGACY_KEY)).toBeNull();
		expect(operations.filter((op) => op === `set:${LEGACY_KEY}`)).toHaveLength(1);
	});

	it('keeps partial profile overrides independent from general edits, resets and reloads', () => {
		const handle = createWordysSettings();
		const facade = new SettingsStore(handle);
		const first = getProfilesState().activeProfileId!;
		const second = createProfile({ name: 'Second' }).id;
		setProfilesUiEnabled(true);
		expect(facade.set({ cardRepetitions: 5, hintDuration: 2000 }, 'general').isOk()).toBe(true);
		setActiveProfile(second);
		expect(handle.set({ cardRepetitions: 0, boosterEnabled: false }, 'profile').isOk()).toBe(true);
		expect(handle.getOverride()).toEqual({ cardRepetitions: 0, boosterEnabled: false });
		expect(facade.cardRepetitions).toBe(0);
		expect(facade.set({ hintDuration: 500 }, 'general').isOk()).toBe(true);
		expect(handle.getGeneral().cardRepetitions).toBe(5);
		expect(handle.getGeneral().boosterEnabled).toBe(true);
		const writes = operations.length;
		handle.get();
		handle.getGeneral();
		facade.toJSON();
		expect(operations).toHaveLength(writes);
		const beforeSwitch = operations.length;
		setActiveProfile(first);
		expect(facade.cardRepetitions).toBe(5);
		expect(operations.slice(beforeSwitch)).toEqual([
			`set:${STATE_KEY}`,
			'remove:learn-booster-config'
		]);
		setActiveProfile(second);
		expect(facade.cardRepetitions).toBe(0);
		expect(handle.clearOverride('cardRepetitions').isOk()).toBe(true);
		expect(facade.cardRepetitions).toBe(5);
		expect(handle.overriddenKeys()).toEqual(['boosterEnabled']);
		expect(facade.reset('profile').isOk()).toBe(true);
		expect(handle.get()).toEqual(DEFAULT_SETTINGS);
		expect(handle.getGeneral().hintDuration).toBe(500);
		facade.destroy();
		_resetProfilesStateForTesting();
		const reloaded = createWordysSettings();
		expect(getProfilesState().activeProfileId).toBe(second);
		expect(reloaded.get()).toEqual(DEFAULT_SETTINGS);
		expect(reloaded.clearOverride().isOk()).toBe(true);
		expect(reloaded.get().hintDuration).toBe(500);
		expect(reloaded.set(DEFAULT_SETTINGS, 'general').isOk()).toBe(true);
		expect(reloaded.get()).toEqual(DEFAULT_SETTINGS);
	});

	it('routes hidden-profile patches to general without copying effective snapshots', () => {
		const handle = createWordysSettings();
		setProfilesUiEnabled(true);
		expect(handle.set({ cardRepetitions: 0 }, 'profile').isOk()).toBe(true);
		setProfilesUiEnabled(false);
		expect(handle.set({ boosterEnabled: false }, 'profile').isOk()).toBe(true);
		expect(handle.getOverride()).toEqual({ cardRepetitions: 0 });
		expect(handle.getGeneral().cardRepetitions).toBe(2);
		expect(handle.getGeneral().boosterEnabled).toBe(false);
	});

	it('shares real cold initialization even when the game booster is disabled', async () => {
		const handle = createWordysSettings();
		expect(handle.set({ boosterEnabled: false }, 'general').isOk()).toBe(true);
		const config = { ...getDefaultBoosterConfig(), rewardType: 'site' as const, turnsPerReward: 9 };
		const saved = createProfile({ name: 'Saved', boosterConfig: config });
		setActiveProfile(saved.id);
		_resetProfilesStateForTesting();
		expect(createWordysSettings().get().boosterEnabled).toBe(false);
		const init = vi.spyOn(boosterService, 'init');
		const first = initializeBooster();
		expect(initializeBooster()).toBe(first);
		await first;
		expect(initializeBooster()).toBe(first);
		expect(init).toHaveBeenCalledOnce();
		expect(getProfilesState().profiles[saved.id].boosterConfig.turnsPerReward).toBe(9);
		expect(handle.get().boosterEnabled).toBe(false);
	});
});

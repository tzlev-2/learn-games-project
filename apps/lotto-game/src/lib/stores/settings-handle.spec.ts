import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type } from 'arktype';
import { defineGameSettings } from '../../../../../packages/learn-booster-kit/src/lib/config/game-settings';
import {
	_resetProfilesStateForTesting, createProfile, getProfilesState,
	setActiveProfile, setProfilesUiEnabled
} from '../../../../../packages/learn-booster-kit/src/lib/config/profile-manager';
import { DEFAULT_SETTINGS, LottoSettingsSchema, settingsDefinition } from './settings-schema';
import { SettingsStore } from './settings.svelte';
import { boosterService } from 'learn-booster-kit';
import { getDefaultBoosterConfig } from '../../../../../packages/learn-booster-kit/src/lib/config/default-config';
import { initializeBooster } from '$lib/services/booster-init';

const key = 'learn-booster-profiles:v1';
const legacy = settingsDefinition.legacyStorageKey;
const gameId = settingsDefinition.gameId;
const values = new Map<string, string>();
const storage = {
	getItem: (key: string) => values.get(key) ?? null,
	setItem: (key: string, value: string) => { values.set(key, value); },
	removeItem: (key: string) => { values.delete(key); }
};
const selections = {
	letters: { letters: ['א', 'ב'] },
	'hebrew-letters': { letters: ['ba', 'ga'], vowels: ['hirik'] },
	shapes: { shapes: ['circle'] },
	reading: { readingItems: ['aleph'] }
};
const providerSettings = { shapes: { colorMode: 'uniform' } };

beforeEach(() => {
	values.clear();
	vi.stubGlobal('window', { localStorage: storage, location: { href: 'http://localhost/', hostname: 'localhost', pathname: '/' } });
	vi.stubGlobal('localStorage', storage);
	_resetProfilesStateForTesting();
});
afterEach(() => {
	vi.restoreAllMocks();
	_resetProfilesStateForTesting();
	vi.unstubAllGlobals();
});

describe('lotto real handle migration and storage contract', () => {
	it.each([1, 2, 3])('migrates v%s synchronously before booster init and removes only the persisted legacy source', (schemaVersion) => {
		const raw = {
			...DEFAULT_SETTINGS, schemaVersion, gameMode: 'memory', pairCount: 6,
			feedbackDurationSec: 0, totalRounds: 0, boosterEnabled: false, autoBooster: false,
			enableDeselect: false, hideMatchedCards: true, autoNextRound: false,
			contentType: 'shapes', selectedShapes: ['circle'], colorMode: 'uniform',
			contentProviderId: 'shapes', contentSelections: selections,
			contentSettings: schemaVersion === 2 ? {
				selectedLetters: ['א', 'ב'], selectedShapes: ['circle'], selectedItems: ['aleph'], colorMode: 'uniform'
			} : providerSettings
		};
		storage.setItem(legacy, JSON.stringify(raw));
		storage.setItem('unrelated', 'keep');
		const originalRemove = storage.removeItem;
		const remove = vi.spyOn(storage, 'removeItem');
		remove.mockImplementation((name) => {
			if (name === legacy) expect(JSON.parse(storage.getItem(key)!).generalGameSettings[gameId].data.pairCount).toBe(6);
			originalRemove(name);
		});
		const handle = defineGameSettings(settingsDefinition);
		expect(handle.get()).toMatchObject({ pairCount: 6, totalRounds: 0, boosterEnabled: false, autoBooster: false, enableDeselect: false, hideMatchedCards: true });
		if (schemaVersion > 1) expect(handle.get().feedbackDurationSec).toBe(0);
		expect(handle.get().contentSelections.shapes).toEqual({ shapes: ['circle'] });
		expect(handle.get().contentSettings).toEqual(providerSettings);
		expect(storage.getItem(legacy)).toBeNull();
		expect(storage.getItem('unrelated')).toBe('keep');
		const snapshot = handle.get();
		_resetProfilesStateForTesting();
		expect(defineGameSettings(settingsDefinition).get()).toEqual(snapshot);
	});

	it('honors an existing destination after interrupted source removal', () => {
		const handle = defineGameSettings(settingsDefinition);
		expect(handle.set({ pairCount: 18 }, 'general').isOk()).toBe(true);
		storage.setItem(legacy, JSON.stringify({ pairCount: 4 }));
		_resetProfilesStateForTesting();
		expect(defineGameSettings(settingsDefinition).get().pairCount).toBe(18);
		expect(storage.getItem(legacy)).toBeNull();
	});

	it('backs up invalid JSON, preserves the source on quota failure, and retries on reload', () => {
		storage.setItem(legacy, '{invalid');
		defineGameSettings(settingsDefinition);
		expect(storage.getItem(`${legacy}:invalid-backup`)).toBe('{invalid');
		values.clear();
		_resetProfilesStateForTesting();
		const raw = JSON.stringify({ schemaVersion: 3, pairCount: 7, boosterEnabled: false });
		storage.setItem(legacy, raw);
		const original = storage.setItem;
		vi.spyOn(storage, 'setItem').mockImplementation((name, value) => {
			if (name === key) throw new Error('quota');
			original(name, value);
		});
		expect(defineGameSettings(settingsDefinition).get().pairCount).toBe(7);
		expect(storage.getItem(legacy)).toBe(raw);
		vi.restoreAllMocks();
		_resetProfilesStateForTesting();
		expect(defineGameSettings(settingsDefinition).get().pairCount).toBe(7);
		expect(storage.getItem(legacy)).toBeNull();
	});

	it('rejects malformed edits via the ArkType schema without persisting', () => {
		const handle = defineGameSettings(settingsDefinition);
		const previous = storage.getItem(key);
		for (const patch of [
			{ gameMode: 'other' }, { pairCount: '6' }, { boosterEnabled: 'false' },
			{ totalRounds: Infinity }, { feedbackDurationSec: -Infinity },
			{ contentSelections: { letters: { letters: [3] } } }, { contentSettings: { shapes: 'uniform' } }
		]) {
			expect(LottoSettingsSchema({ ...DEFAULT_SETTINGS, ...patch })).toBeInstanceOf(type.errors);
			// בקשת כתיבה חיצונית פגומה חייבת לחזור כ-Result גם בלי עזרת הטיפוסים.
			expect(handle.set(patch as never, 'general').isErr()).toBe(true);
		}
		expect(storage.getItem(key)).toBe(previous);
	});
});

describe('lotto general and profile scopes with real subscriptions', () => {
	it('hydrates state v2 into general and partial profile differences before init', () => {
		defineGameSettings(settingsDefinition);
		const a = getProfilesState().activeProfileId!;
		const b = createProfile({ name: 'Second' }).id;
		const old = { ...getProfilesState(), schemaVersion: 2, generalGameSettings: undefined, uiEnabled: true };
		old.profiles[a].gameSettings = { [gameId]: { schemaVersion: 3, data: { ...DEFAULT_SETTINGS, pairCount: 4, contentSelections: selections } } };
		old.profiles[b].gameSettings = { [gameId]: { schemaVersion: 3, data: { ...DEFAULT_SETTINGS, pairCount: 8, contentSelections: selections } } };
		storage.setItem(key, JSON.stringify(old));
		_resetProfilesStateForTesting();
		const handle = defineGameSettings(settingsDefinition);
		expect(handle.get().pairCount).toBe(4);
		expect(handle.getGeneral().contentSelections).toEqual(selections);
		setActiveProfile(b);
		expect(handle.getOverride()).toEqual({ pairCount: 8 });
	});

	it('keeps nested fields whole, preserves provider choices across switches and reload, and clears one or all overrides', () => {
		const handle = defineGameSettings(settingsDefinition);
		const store = new SettingsStore(handle);
		const a = getProfilesState().activeProfileId!;
		const b = createProfile({ name: 'Second' }).id;
		setProfilesUiEnabled(true);
		expect(handle.set({ pairCount: 4, contentSelections: selections, contentSettings: { ...providerSettings, reading: { custom: 0 } } }, 'general').isOk()).toBe(true);
		const seen: number[] = [];
		const stop = handle.subscribe((value) => seen.push(value.pairCount));
		setActiveProfile(b);
		const own = { shapes: { shapes: ['star'] } };
		expect(handle.set({ pairCount: 8, contentSelections: own, contentSettings: { shapes: { colorMode: 'random' } } }, 'profile').isOk()).toBe(true);
		expect(handle.get().contentSelections).toEqual(own);
		expect(handle.get().contentSettings).toEqual({ shapes: { colorMode: 'random' } });
		expect(handle.getGeneral().contentSettings.reading).toEqual({ custom: 0 });
		expect(handle.getGeneral().contentSelections).toEqual(selections);
		expect(store.pairCount).toBe(8);
		expect(store.setProvider('reading', 'profile').isOk()).toBe(true);
		expect(store.updateSelection({ readingItems: ['bet'] }, 'profile').isOk()).toBe(true);
		expect(store.setProvider('shapes', 'profile').isOk()).toBe(true);
		expect(store.getCurrentSelection()).toEqual({ shapes: ['star'] });
		expect(store.updateProviderSettings({ colorMode: 'uniform' }, 'profile').isOk()).toBe(true);
		expect(handle.set({ pairCount: 6, feedbackDurationSec: 0, boosterEnabled: false }, 'general').isOk()).toBe(true);
		expect(handle.get().pairCount).toBe(8);
		expect(handle.getGeneral().pairCount).toBe(6);
		const snapshot = store.toJSON();
		expect(structuredClone(snapshot)).toEqual(handle.get());
		expect(Object.values(snapshot).some((value) => typeof value === 'function')).toBe(false);
		snapshot.contentSelections.shapes.shapes.push('circle');
		expect(store.getCurrentSelection()).toEqual({ shapes: ['star'] });
		setActiveProfile(a);
		expect(store.contentSelections).toEqual(selections);
		setActiveProfile(b);
		expect(store.contentSelections.reading).toEqual({ readingItems: ['bet'] });
		expect(handle.clearOverride('pairCount').isOk()).toBe(true);
		expect(store.pairCount).toBe(6);
		stop();
		store.destroy();
		_resetProfilesStateForTesting();
		const reloaded = defineGameSettings(settingsDefinition);
		expect(reloaded.get().contentSelections).toEqual({ ...own, reading: { readingItems: ['bet'] } });
		expect(reloaded.clearOverride().isOk()).toBe(true);
		expect(reloaded.overriddenKeys()).toEqual([]);
		expect(reloaded.get()).toEqual(reloaded.getGeneral());
		expect(seen).toContain(8);
	});

	it('keeps compatibility setters field-specific and never persists a subscription notification', () => {
		const handle = defineGameSettings(settingsDefinition);
		const store = new SettingsStore(handle);
		const a = getProfilesState().activeProfileId!;
		const b = createProfile({ name: 'Second' }).id;
		setProfilesUiEnabled(true);
		setActiveProfile(b);
		expect(handle.set({ pairCount: 14 }, 'profile').isOk()).toBe(true);
		store.boosterEnabled = false;
		expect(handle.getGeneral().pairCount).toBe(10);
		expect(handle.getGeneral().boosterEnabled).toBe(false);
		const write = vi.spyOn(storage, 'setItem');
		setActiveProfile(a);
		expect(write).toHaveBeenCalledTimes(1);
		expect(store.pairCount).toBe(10);
		write.mockImplementationOnce(() => { throw new Error('quota'); });
		expect(store.set({ pairCount: 9 }, 'general').isErr()).toBe(true);
		expect(write).toHaveBeenCalledTimes(2);
		store.destroy();
	});

	it('routes edits to general when profiles are hidden while keeping existing overrides', () => {
		const handle = defineGameSettings(settingsDefinition);
		setProfilesUiEnabled(true);
		expect(handle.set({ pairCount: 8 }, 'profile').isOk()).toBe(true);
		setProfilesUiEnabled(false);
		expect(handle.set({ boosterEnabled: false }, 'profile').isOk()).toBe(true);
		expect(handle.getOverride()).toEqual({ pairCount: 8 });
		expect(handle.getGeneral().boosterEnabled).toBe(false);
		expect(handle.get().pairCount).toBe(8);
	});
});


describe('shared booster initialization', () => {
	it('shares the real pending init even when disabled and preserves the saved profile booster settings', async () => {
		const handle = defineGameSettings(settingsDefinition);
		expect(handle.set({ boosterEnabled: false, totalRounds: 2 }, 'general').isOk()).toBe(true);
		const config = { ...getDefaultBoosterConfig(), rewardType: 'site' as const, turnsPerReward: 9 };
		const profile = createProfile({ name: 'Saved', boosterConfig: config });
		setActiveProfile(profile.id);
		_resetProfilesStateForTesting();
		const reloaded = defineGameSettings(settingsDefinition);
		const init = vi.spyOn(boosterService, 'init');
		const first = initializeBooster();
		expect(initializeBooster()).toBe(first);
		await first;
		expect(initializeBooster()).toBe(first);
		expect(init).toHaveBeenCalledTimes(1);
		expect(reloaded.get().boosterEnabled).toBe(false);
		expect(getProfilesState().profiles[profile.id].boosterConfig.turnsPerReward).toBe(9);
	});
});

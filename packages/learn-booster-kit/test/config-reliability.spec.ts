// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDefaultBoosterConfig } from '../src/lib/config/default-config';
import { decodeBoosterConfig, decodeProfiles, mergeConfigCandidate } from '../src/lib/config/config-validation';
import { CONFIG_KEY, PROFILES_KEY } from '../src/lib/config/config-storage';
import { registerGameSchema, _clearGameSchemaRegistryForTesting } from '../src/lib/config/migrations';
import * as profiles from '../src/lib/config/profile-manager';
import * as manager from '../src/lib/config/config-manager';

beforeEach(async () => {
  vi.restoreAllMocks(); localStorage.clear(); profiles._resetProfilesStateForTesting();
  _clearGameSchemaRegistryForTesting();
  await manager.initializeConfig();
});
const cfg = () => ({ ...getDefaultBoosterConfig(), rewardType: 'site' as const });

describe('config decoding and persistence', () => {
  it('migrates partial v1, preserves good fields and repairs only invalid numbers', () => {
    const raw = Object.freeze({ schemaVersion: 1, turnsPerReward: -2, rewardDisplayDurationMs: 7000, app: Object.freeze({ packageName: 'keep.me' }) });
    const result = decodeBoosterConfig(raw)._unsafeUnwrap();
    expect(result.value).toMatchObject({ schemaVersion: 2, turnsPerReward: 1, rewardDisplayDurationMs: 7000, app: { packageName: 'keep.me' } });
    expect(result.warnings).toEqual(['turnsPerReward']);
    expect(decodeBoosterConfig(result.value)._unsafeUnwrap().value).toEqual(result.value);
    expect(raw.turnsPerReward).toBe(-2);
    for (const invalid of [null, [], 12, { schemaVersion: 3 }, { schemaVersion: 1.5 }, { video: null }]) expect(decodeBoosterConfig(invalid).isErr()).toBe(true);
  });
  it('replaces arrays in immutable candidates while public deepMerge keeps legacy behavior', () => {
    const defaults = getDefaultBoosterConfig();
    defaults.video.videos = [{ url: 'a', mimeType: 'video/mp4' }, { url: 'b', mimeType: 'video/mp4' }];
    const patch = Object.freeze({ video: Object.freeze({ videos: Object.freeze([]) }) });
    const next = mergeConfigCandidate(defaults, patch);
    expect(next).toMatchObject({ video: { videos: [] } });
    expect(defaults.video.videos).toHaveLength(2);
    expect(getDefaultBoosterConfig().video.videos).toEqual([]);
    expect(manager.deepMerge({ items: [1, 2] }, { items: [3] })).toEqual({ items: [3, 2] });
  });
  it('accepts reactive proxy candidates from existing settings consumers without mutating them', async () => {
    const source = cfg();
    source.video.videos = [{ url: '/video.webm', mimeType: 'video/webm' }];
    const reactive = { ...source, video: new Proxy({ ...source.video, videos: new Proxy(source.video.videos, {}) }, {}) };
    const result = await manager.updateConfigResult(new Proxy(reactive, {}));
    expect(result.isOk()).toBe(true);
    expect(manager.getAllConfig().video.videos).toEqual(source.video.videos);
    result._unsafeUnwrap().video.videos.length = 0;
    expect(source.video.videos).toHaveLength(1);
    expect(manager.getAllConfig().video.videos).toHaveLength(1);
  });
  it('decodes profiles, dirty and import through the same migration before strict schema', () => {
    const initial = profiles.getProfilesState();
    const active = initial.activeProfileId!;
    const raw = { ...initial, profiles: { ...initial.profiles, [active]: { ...initial.profiles[active], boosterConfig: { ...cfg(), schemaVersion: 1, turnsPerReward: 0 } } }, dirtyBoosterConfig: { ...cfg(), schemaVersion: 1, turnsPerReward: 2.5 } };
    const decoded = decodeProfiles(raw)._unsafeUnwrap();
    expect(decoded.value.profiles[active].boosterConfig.turnsPerReward).toBe(1);
    expect(decoded.value.dirtyBoosterConfig?.turnsPerReward).toBe(1);
    const imported = profiles.importProfilesResult({ schemaVersion: 2, profiles: Object.values(raw.profiles), activeProfileId: active, uiEnabled: true }, { replace: true });
    expect(imported.isOk()).toBe(true);
    expect(profiles.getActiveProfile()?.boosterConfig.schemaVersion).toBe(2);
  });
  it('does not publish or overwrite config when the second write fails', async () => {
    expect((await manager.updateConfigResult(cfg())).isOk()).toBe(true);
    const before = manager.getAllConfig();
    const profileBefore = profiles.getProfilesState();
    const rawBefore = localStorage.getItem(CONFIG_KEY);
    const listener = vi.fn(); manager.addConfigListener(listener);
    const profileListener = vi.fn(); profiles.addProfilesListener(profileListener);
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(key, value) {
      if (key === PROFILES_KEY) throw new Error('quota');
      set(key, value);
    });
    const result = await manager.updateConfigResult({ turnsPerReward: 7 });
    expect(result._unsafeUnwrapErr().kind).toBe('storage');
    expect(localStorage.getItem(CONFIG_KEY)).toBe(rawBefore);
    expect(manager.getAllConfig()).toEqual(before);
    expect(profiles.getProfilesState()).toEqual(profileBefore);
    expect(listener).not.toHaveBeenCalled(); expect(profileListener).not.toHaveBeenCalled();
  });
  it('reports compensation failure with both causes', async () => {
    await manager.updateConfigResult(cfg());
    const set = localStorage.setItem.bind(localStorage);
    let configWrites = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(key, value) {
      if (key === PROFILES_KEY) throw new Error('profile failure');
      if (key === CONFIG_KEY && ++configWrites > 1) throw new Error('rollback failure');
      set(key, value);
    });
    const result = await manager.updateConfigResult({ turnsPerReward: 4 });
    expect(result._unsafeUnwrapErr()).toMatchObject({ kind: 'compensation', cause: expect.any(Error), compensationCause: expect.any(Error) });
  });
  it('keeps the keyspace stable through routine config, dirty and profile edits', async () => {
    await manager.updateConfigResult(cfg());
    const recoveryKey = `${CONFIG_KEY}:raw-backup:existing-recovery`;
    localStorage.setItem(recoveryKey, 'retained recovery source');
    const keys = Object.keys(localStorage).sort();
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      if (key.includes(':raw-backup:')) throw new Error('Routine saves must not write durable backups');
      set(key, value);
    });
    for (let turns = 2; turns <= 26; turns++) {
      profiles.markDirtyBoosterConfig({ ...cfg(), turnsPerReward: turns });
      expect((await manager.updateConfigResult({ turnsPerReward: turns })).isOk()).toBe(true);
      profiles.setProfilesUiEnabled(turns % 2 === 0);
    }
    expect(Object.keys(localStorage).sort()).toEqual(keys);
    expect(localStorage.getItem(recoveryKey)).toBe('retained recovery source');
    expect(manager.getAllConfig().turnsPerReward).toBe(26);
    expect(profiles.getProfilesState().dirtyBoosterConfig).toBeNull();
  });
  it.each([1, 2])('backs up raw before version %i migration/repair, and blocks a failed backup', async (schemaVersion) => {
    const raw = JSON.stringify({ schemaVersion, rewardType: 'site', turnsPerReward: schemaVersion === 1 ? 2 : 0 });
    localStorage.setItem(CONFIG_KEY, raw);
    manager.loadConfigResult();
    expect(localStorage.getItem(CONFIG_KEY)).toBe(raw);
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function(key, value) {
      if (key.includes(':raw-backup:')) throw new Error('backup quota');
      set(key, value);
    });
    expect((await manager.updateConfigResult({ turnsPerReward: 3 })).isErr()).toBe(true);
    expect(localStorage.getItem(CONFIG_KEY)).toBe(raw);
    vi.restoreAllMocks();
    expect((await manager.updateConfigResult({ turnsPerReward: 3 })).isOk()).toBe(true);
    expect(Object.keys(localStorage).some(key => key.includes(':raw-backup:') && localStorage.getItem(key) === raw)).toBe(true);
    const keys = Object.keys(localStorage).sort();
    expect((await manager.updateConfigResult({ turnsPerReward: 4 })).isOk()).toBe(true);
    expect(Object.keys(localStorage).sort()).toEqual(keys);
  });
  it('backs up migrated profile and dirty raw once before a profile edit', () => {
    const initial = profiles.getProfilesState();
    const active = initial.activeProfileId!;
    const raw = JSON.stringify({ ...initial,
      profiles: { ...initial.profiles, [active]: { ...initial.profiles[active], boosterConfig: { ...cfg(), schemaVersion: 1 } } },
      dirtyBoosterConfig: { ...cfg(), schemaVersion: 2, turnsPerReward: 0 },
    });
    localStorage.setItem(PROFILES_KEY, raw);
    expect(profiles.loadProfilesResult()._unsafeUnwrap().migrated).toBe(true);
    const before = profiles.getProfilesState();
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      if (key.includes(':raw-backup:')) throw new Error('backup quota');
      set(key, value);
    });
    expect(() => profiles.markDirtyBoosterConfig(cfg())).toThrow();
    expect(localStorage.getItem(PROFILES_KEY)).toBe(raw);
    expect(profiles.getProfilesState()).toEqual(before);
    vi.restoreAllMocks();
    profiles.markDirtyBoosterConfig(cfg());
    expect(Object.keys(localStorage).some(key => key.startsWith(`${PROFILES_KEY}:raw-backup:`) && localStorage.getItem(key) === raw)).toBe(true);
    const keys = Object.keys(localStorage).sort();
    profiles.clearDirtyBoosterConfig();
    profiles.setProfilesUiEnabled(false);
    expect(Object.keys(localStorage).sort()).toEqual(keys);
  });
  it('includes registered game migrations when deciding to preserve profiles raw', () => {
    registerGameSchema('backup-game', { currentVersion: 2, migrate: data => ({ previous: data }) });
    const initial = profiles.getProfilesState();
    const active = initial.activeProfileId!;
    const raw = JSON.stringify({ ...initial, profiles: { ...initial.profiles, [active]: {
      ...initial.profiles[active], gameSettings: { 'backup-game': { schemaVersion: 1, data: { keep: true } } },
    } } });
    localStorage.setItem(PROFILES_KEY, raw);
    expect(profiles.loadProfilesResult()._unsafeUnwrap().migrated).toBe(true);
    profiles.setProfilesUiEnabled(!initial.uiEnabled);
    expect(profiles.getActiveProfileGameSettings('backup-game')).toEqual({ schemaVersion: 2, data: { previous: { keep: true } } });
    expect(Object.keys(localStorage).some(key => key.startsWith(`${PROFILES_KEY}:raw-backup:`) && localStorage.getItem(key) === raw)).toBe(true);
    const keys = Object.keys(localStorage).sort();
    profiles.setProfilesUiEnabled(initial.uiEnabled);
    expect(Object.keys(localStorage).sort()).toEqual(keys);
  });
  it('keeps legacy raw unchanged during cold initialization and commits profile switches atomically', async () => {
    localStorage.clear(); profiles._resetProfilesStateForTesting();
    const raw = JSON.stringify({ schemaVersion: 1, rewardType: 'site', turnsPerReward: 2 });
    localStorage.setItem(CONFIG_KEY, raw);
    await manager.initializeConfig();
    expect(localStorage.getItem(CONFIG_KEY)).toBe(raw);
    const firstId = profiles.getActiveProfile()!.id;
    const second = profiles.createProfile({ name: 'Second', boosterConfig: { ...cfg(), turnsPerReward: 5 } });
    profiles.setActiveProfile(second.id);
    expect(manager.getAllConfig().turnsPerReward).toBe(5);
    expect(JSON.parse(localStorage.getItem(CONFIG_KEY)!).turnsPerReward).toBe(5);
    const before = manager.getAllConfig(); const stateBefore = profiles.getProfilesState();
    const set = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      if (key === PROFILES_KEY) throw new Error('profile write failed');
      set(key, value);
    });
    expect(() => profiles.setActiveProfile(firstId)).toThrow();
    expect(profiles.getProfilesState()).toEqual(stateBefore);
    expect(manager.getAllConfig()).toEqual(before);
    expect(JSON.parse(localStorage.getItem(CONFIG_KEY)!).turnsPerReward).toBe(5);
  });
  it('commits before a later profile write: saving has no media-loading window to go stale in', async () => {
    await manager.updateConfigResult(cfg());
    const pending = manager.updateConfigResult({ turnsPerReward: 8 });
    profiles.createProfile({ name: 'Second profile', boosterConfig: cfg() });
    expect((await pending)._unsafeUnwrap().turnsPerReward).toBe(8);
  });
  it('migrates v1 imports and preserves malformed profiles raw during recovery', async () => {
    const profile = profiles.getActiveProfile()!;
    const { boosterConfig, ...rest } = profile;
    const imported = profiles.importProfilesResult({ schemaVersion: 1, profiles: [{ ...rest, config: { ...boosterConfig, _configSchemaVersion: 1, gameSettings: { lesson: { keep: true } } } }], activeProfileId: profile.id, uiEnabled: true }, { replace: true });
    expect(imported.isOk()).toBe(true);
    expect(profiles.getActiveProfile()?.gameSettings?.lesson).toEqual({ schemaVersion: 1, data: { keep: true } });
    const raw = '{"schemaVersion":3,"profiles":{"valuable":{}}}';
    localStorage.setItem(PROFILES_KEY, raw);
    expect(profiles.loadProfilesResult().isErr()).toBe(true);
    expect((await manager.updateConfigResult({ turnsPerReward: 5 })).isErr()).toBe(true);
    expect(localStorage.getItem(PROFILES_KEY)).toBe(raw);
  });
  it('returns storage read errors and never publishes a new candidate', async () => {
    const before = manager.getAllConfig();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
    expect((await manager.updateConfigResult(cfg()))._unsafeUnwrapErr().kind).toBe('storage');
    expect(manager.getAllConfig()).toEqual(before);
  });
  it('preserves malformed/future config raw and exposes recovery without autosave', async () => {
    const raw = '{"schemaVersion":99,"valuable":"data"}'; localStorage.setItem(CONFIG_KEY, raw);
    expect(manager.loadConfigResult().isErr()).toBe(true);
    expect((await manager.updateConfigResult({ turnsPerReward: 3 })).isErr()).toBe(true);
    expect(localStorage.getItem(CONFIG_KEY)).toBe(raw);
    localStorage.removeItem(CONFIG_KEY);
    manager.loadConfigResult();
  });
});

describe('שמירה אינה תלויה בטעינת סרטונים', () => {
  it('שומר הגדרה כש־Drive נכשל, ואינו פונה ל־Drive בשינוי שאינו של מקור', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 403 }));
    const base = await manager.updateConfigResult({ rewardType: 'video', video: { source: 'google-drive' } });
    expect(base.isOk()).toBe(true);
    fetchSpy.mockClear();
    const saved = await manager.updateConfigResult({ turnsPerReward: 4 });
    expect(saved._unsafeUnwrap().turnsPerReward).toBe(4);
    expect(manager.getAllConfig().turnsPerReward).toBe(4);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('שינוי תיקייה נשמר ומנקה את רשימת המקור הקודם', async () => {
    await manager.updateConfigResult({ rewardType: 'video', video: { videos: [{ url: 'old', mimeType: 'video/mp4' }] } });
    const saved = await manager.updateConfigResult({ video: { googleDriveFolderUrl: 'https://drive.google.com/drive/folders/abc' } });
    expect(saved._unsafeUnwrap().video).toMatchObject({ googleDriveFolderUrl: 'https://drive.google.com/drive/folders/abc', videos: [] });
  });
});

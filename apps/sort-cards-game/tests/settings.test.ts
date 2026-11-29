import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { type } from "arktype";
import { DEFAULT_SETTINGS, SortCardsSettingsSchema, migrateLegacySettings, settingsDefinition } from "../src/lib/stores/settings-schema";
import { defineGameSettings } from "../../../packages/learn-booster-kit/src/lib/config/game-settings";
import { initializeConfig } from "../../../packages/learn-booster-kit/src/lib/config/config-manager";
import { _resetProfilesStateForTesting, createProfile, getProfilesState, setActiveProfile, setProfilesUiEnabled } from "../../../packages/learn-booster-kit/src/lib/config/profile-manager";

const STATE_KEY = "learn-booster-profiles:v1";
const LEGACY_KEY = settingsDefinition.legacyStorageKey;
const values = new Map<string, string>();
const operations: string[] = [];
let rejectedWrite: string | undefined;
let interruptedRemoval = false;
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem(key: string, value: string) {
    operations.push(`set:${key}`);
    if (key === rejectedWrite) throw new Error("quota");
    values.set(key, value);
  },
  removeItem(key: string) {
    operations.push(`remove:${key}`);
    if (key === LEGACY_KEY && interruptedRemoval) throw new Error("interrupted removal");
    values.delete(key);
  },
};
const readState = () => JSON.parse(storage.getItem(STATE_KEY)!);

beforeEach(() => {
  values.clear(); operations.length = 0; rejectedWrite = undefined; interruptedRemoval = false;
  Object.defineProperty(globalThis, "window", { value: { localStorage: storage, location: new URL("https://sort-cards-game.pages.dev/") }, configurable: true });
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  _resetProfilesStateForTesting();
});
afterEach(() => {
  _resetProfilesStateForTesting();
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "localStorage");
});

describe("sort cards settings migration and persistence", () => {
  it("keeps the original nine defaults and returns independent plain snapshots", () => {
    assert.deepEqual(DEFAULT_SETTINGS, {
      contentPackId: "animals-plants", cardsPerRound: 8, cooldownMs: 3000,
      resetCooldownOnTap: false, shuffleCards: true, shuffleRounds: false,
      boosterEnabled: true, gameMode: "manual_end", voiceEnabled: false,
    });
    const handle = defineGameSettings(settingsDefinition);
    assert.deepEqual(handle.get(), DEFAULT_SETTINGS);
    const snapshot = structuredClone(handle.get());
    snapshot.cooldownMs = 9999;
    assert.equal(handle.get().cooldownMs, 3000);
    assert.deepEqual(Object.keys(snapshot).sort(), Object.keys(DEFAULT_SETTINGS).sort());
    assert.ok(Object.values(snapshot).every((value) => typeof value !== "function"));
    assert.equal(storage.getItem(LEGACY_KEY), null);
  });

  it("preserves false and zero and fills only missing or null legacy fields", () => {
    const legacy = { cardsPerRound: 0, cooldownMs: 0, resetCooldownOnTap: false,
      shuffleCards: false, shuffleRounds: false, boosterEnabled: false, voiceEnabled: false };
    const before = structuredClone(legacy);
    assert.deepEqual(migrateLegacySettings(legacy), { ...DEFAULT_SETTINGS, ...legacy });
    assert.deepEqual(legacy, before);
    assert.deepEqual(migrateLegacySettings({ voiceEnabled: null }), DEFAULT_SETTINGS);
    assert.ok(!(SortCardsSettingsSchema(migrateLegacySettings(legacy)) instanceof type.errors));
  });

  it("rejects wrong types and malformed documents at the schema boundary", () => {
    for (const raw of [null, [], "pack", { cardsPerRound: "8" }, { cooldownMs: -1 }, { gameMode: "other" }, { voiceEnabled: 0 }]) {
      assert.ok(SortCardsSettingsSchema(migrateLegacySettings(raw)) instanceof type.errors);
    }
  });

  for (const version of [undefined, 1]) {
    it(`hydrates legacy version ${version ?? "absent"} synchronously before initialization`, async () => {
      const legacy = { schemaVersion: version, contentPackId: "shapes", cooldownMs: 0,
        shuffleCards: false, boosterEnabled: false, voiceEnabled: false };
      storage.setItem(LEGACY_KEY, JSON.stringify(legacy));
      const handle = defineGameSettings(settingsDefinition);
      const seen: number[] = [];
      const unsubscribe = handle.subscribe((next) => seen.push(next.cooldownMs));
      assert.equal(handle.get().contentPackId, "shapes");
      assert.equal(handle.get().boosterEnabled, false);
      assert.equal(handle.get().cooldownMs, 0);
      assert.deepEqual(seen, [0]);
      assert.equal(storage.getItem(LEGACY_KEY), null);
      assert.equal(readState().generalGameSettings[settingsDefinition.gameId].data.cooldownMs, 0);
      await initializeConfig();
      assert.equal(handle.get().cooldownMs, 0);
      assert.equal(handle.get().shuffleCards, false);
      assert.deepEqual(seen, [0]);
      unsubscribe();
      _resetProfilesStateForTesting();
      assert.deepEqual(defineGameSettings(settingsDefinition).get(), { ...DEFAULT_SETTINGS,
        contentPackId: "shapes", cooldownMs: 0, shuffleCards: false, boosterEnabled: false });
    });
  }

  it("backs up invalid JSON or schema before replacing the old document with defaults", () => {
    for (const raw of ["{broken", JSON.stringify({ voiceEnabled: "false" })]) {
      values.clear(); operations.length = 0; _resetProfilesStateForTesting();
      storage.setItem(LEGACY_KEY, raw);
      const handle = defineGameSettings(settingsDefinition);
      assert.deepEqual(handle.get(), DEFAULT_SETTINGS);
      assert.equal(storage.getItem(`${LEGACY_KEY}:invalid-backup`), raw);
      assert.equal(storage.getItem(LEGACY_KEY), null);
      assert.ok(operations.indexOf(`set:${LEGACY_KEY}:invalid-backup`) < operations.indexOf(`remove:${LEGACY_KEY}`));
      assert.deepEqual(readState().generalGameSettings[settingsDefinition.gameId].data, DEFAULT_SETTINGS);
    }
  });

  it("keeps scoped overrides separate through switching, single and full clear, reset and reload", () => {
    const handle = defineGameSettings(settingsDefinition);
    const first = getProfilesState().activeProfileId!;
    const second = createProfile({ name: "Second" });
    setProfilesUiEnabled(true);
    assert.ok(handle.set({ cooldownMs: 4500, shuffleCards: false }, "general").isOk());
    setActiveProfile(second.id);
    assert.ok(handle.set({ cooldownMs: 0, voiceEnabled: true }, "profile").isOk());
    assert.deepEqual(handle.getOverride(), { cooldownMs: 0, voiceEnabled: true });
    assert.equal(handle.getGeneral().cooldownMs, 4500);
    const seen: number[] = [];
    const unsubscribe = handle.subscribe((next) => seen.push(next.cooldownMs));
    const operationCount = operations.length;
    handle.get(); handle.getGeneral();
    assert.equal(operations.length, operationCount);
    setActiveProfile(first);
    assert.equal(handle.get().cooldownMs, 4500);
    setActiveProfile(second.id);
    assert.equal(handle.get().cooldownMs, 0);
    assert.ok(handle.set({ cardsPerRound: 12 }, "general").isOk());
    assert.equal(handle.getGeneral().voiceEnabled, false);
    assert.equal(handle.get().voiceEnabled, true);
    assert.ok(handle.clearOverride("cooldownMs").isOk());
    assert.deepEqual(handle.overriddenKeys(), ["voiceEnabled"]);
    assert.equal(handle.get().cooldownMs, 4500);
    assert.ok(handle.clearOverride().isOk());
    assert.deepEqual(handle.getOverride(), {});
    assert.ok(handle.set(DEFAULT_SETTINGS, "profile").isOk());
    assert.deepEqual(handle.get(), DEFAULT_SETTINGS);
    assert.equal(handle.getGeneral().cardsPerRound, 12);
    assert.ok(handle.clearOverride().isOk());
    assert.ok(handle.set(DEFAULT_SETTINGS, "general").isOk());
    assert.deepEqual(handle.get(), DEFAULT_SETTINGS);
    assert.deepEqual(seen.slice(0, 3), [0, 4500, 0]);
    unsubscribe();
    _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    assert.deepEqual(reloaded.get(), DEFAULT_SETTINGS);
    assert.deepEqual(reloaded.getOverride(), {});
    assert.equal(storage.getItem(LEGACY_KEY), null);
  });

  it("reloads persisted general and sparse overrides for the active profile", () => {
    const handle = defineGameSettings(settingsDefinition);
    const first = getProfilesState().activeProfileId!;
    const second = createProfile({ name: "Persisted" });
    setProfilesUiEnabled(true);
    assert.ok(handle.set({ cooldownMs: 5000, cardsPerRound: 10 }, "general").isOk());
    setActiveProfile(second.id);
    assert.ok(handle.set({ cooldownMs: 0, shuffleCards: false }, "profile").isOk());
    const saved = readState();
    assert.deepEqual(saved.profiles[second.id].gameSettings[settingsDefinition.gameId].data,
      { cooldownMs: 0, shuffleCards: false });
    _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    assert.equal(getProfilesState().activeProfileId, second.id);
    assert.equal(reloaded.get().cooldownMs, 0);
    assert.equal(reloaded.get().cardsPerRound, 10);
    assert.equal(reloaded.get().shuffleCards, false);
    assert.equal(reloaded.getGeneral().cooldownMs, 5000);
    assert.deepEqual(reloaded.getOverride(), { cooldownMs: 0, shuffleCards: false });
    setActiveProfile(first);
    assert.equal(reloaded.get().cooldownMs, 5000);
    assert.equal(reloaded.get().shuffleCards, true);
  });

  it("edits general with profiles hidden without copying effective profile values", () => {
    const handle = defineGameSettings(settingsDefinition);
    setProfilesUiEnabled(true);
    assert.ok(handle.set({ contentPackId: "shapes" }, "profile").isOk());
    setProfilesUiEnabled(false);
    assert.ok(handle.set({ cooldownMs: 0 }, "general").isOk());
    assert.equal(handle.getGeneral().contentPackId, DEFAULT_SETTINGS.contentPackId);
    assert.equal(handle.get().contentPackId, "shapes");
    assert.equal(handle.get().cooldownMs, 0);
  });

  it("returns an explicit error for invalid writes without changing memory or persisted state", () => {
    const handle = defineGameSettings(settingsDefinition);
    const before = storage.getItem(STATE_KEY);
    assert.ok(handle.set({ cooldownMs: -1 }, "general").isErr());
    assert.deepEqual(handle.get(), DEFAULT_SETTINGS);
    assert.equal(storage.getItem(STATE_KEY), before);
  });

  it("keeps legacy on quota failure, runs with memory values and retries on reload", () => {
    const raw = JSON.stringify({ cooldownMs: 0, boosterEnabled: false });
    storage.setItem(LEGACY_KEY, raw);
    rejectedWrite = STATE_KEY;
    const handle = defineGameSettings(settingsDefinition);
    assert.equal(handle.get().cooldownMs, 0);
    assert.equal(handle.get().boosterEnabled, false);
    assert.equal(storage.getItem(LEGACY_KEY), raw);
    assert.equal(storage.getItem(STATE_KEY), null);
    assert.ok(handle.set({ cardsPerRound: 12 }, "general").isErr());
    assert.equal(handle.get().cardsPerRound, 12);
    rejectedWrite = undefined;
    _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    assert.equal(reloaded.get().cooldownMs, 0);
    assert.equal(reloaded.get().cardsPerRound, DEFAULT_SETTINGS.cardsPerRound);
    assert.equal(storage.getItem(LEGACY_KEY), null);
    assert.equal(readState().generalGameSettings[settingsDefinition.gameId].data.boosterEnabled, false);
  });

  it("keeps invalid source when backup cannot persist and retries safely", () => {
    const raw = JSON.stringify({ cooldownMs: "bad" });
    storage.setItem(LEGACY_KEY, raw);
    rejectedWrite = `${LEGACY_KEY}:invalid-backup`;
    assert.deepEqual(defineGameSettings(settingsDefinition).get(), DEFAULT_SETTINGS);
    assert.equal(storage.getItem(LEGACY_KEY), raw);
    assert.equal(storage.getItem(`${LEGACY_KEY}:invalid-backup`), null);
    rejectedWrite = undefined;
    _resetProfilesStateForTesting();
    assert.deepEqual(defineGameSettings(settingsDefinition).get(), DEFAULT_SETTINGS);
    assert.equal(storage.getItem(`${LEGACY_KEY}:invalid-backup`), raw);
    assert.equal(storage.getItem(LEGACY_KEY), null);
  });

  it("does not overwrite a persisted destination after an interrupted source removal", () => {
    storage.setItem(LEGACY_KEY, JSON.stringify({ contentPackId: "shapes" }));
    interruptedRemoval = true;
    const handle = defineGameSettings(settingsDefinition);
    assert.equal(handle.get().contentPackId, "shapes");
    assert.ok(handle.set({ contentPackId: "animals-plants", cooldownMs: 0 }, "general").isOk());
    assert.notEqual(storage.getItem(LEGACY_KEY), null);
    interruptedRemoval = false;
    _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    assert.equal(reloaded.get().contentPackId, "animals-plants");
    assert.equal(reloaded.get().cooldownMs, 0);
    assert.equal(storage.getItem(LEGACY_KEY), null);
    assert.ok(!operations.slice(1).includes(`set:${LEGACY_KEY}`));
  });
});

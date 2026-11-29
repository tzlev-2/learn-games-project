// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type } from "arktype";
import { defineGameSettings } from "../../../../../packages/learn-booster-kit/src/lib/config/game-settings";
import { _resetProfilesStateForTesting, createProfile, getProfilesState, setActiveProfile, setProfilesUiEnabled } from "../../../../../packages/learn-booster-kit/src/lib/config/profile-manager";
import { initializeConfig } from "../../../../../packages/learn-booster-kit/src/lib/config/config-manager";
import { getDefaultBoosterConfig } from "../../../../../packages/learn-booster-kit/src/lib/config/default-config";
import { DEFAULT_SETTINGS, TrainAdditionSettingsSchema, migrateLegacySettings, settingsDefinition } from "../../lib/stores/settings-schema";
import { SettingsStore } from "../../lib/stores/settings.svelte";
import { initializeBooster } from "../../lib/services/booster-init";
import { boosterService } from "learn-booster-kit";

const STATE_KEY = "learn-booster-profiles:v1";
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
    if (key === rejectedWrite) throw new Error("quota");
    values.set(key, value);
  },
  removeItem(key: string) {
    operations.push(`remove:${key}`);
    if (key === LEGACY_KEY && interruptRemoval) throw new Error("interrupted removal");
    values.delete(key);
  },
};
const readState = () => JSON.parse(storage.getItem(STATE_KEY)!);

beforeEach(() => {
  values.clear(); operations.length = 0; rejectedWrite = undefined; interruptRemoval = false;
  vi.stubGlobal("window", { localStorage: storage, location: new URL("https://train-addition-game.pages.dev/") });
  vi.stubGlobal("localStorage", storage);
  _resetProfilesStateForTesting();
});
afterEach(() => {
  vi.restoreAllMocks();
  _resetProfilesStateForTesting();
  vi.unstubAllGlobals();
});

describe("train addition real settings contract", () => {
  it("keeps all eleven original defaults and independent plain snapshots", () => {
    expect(DEFAULT_SETTINGS).toEqual({ maxA: 5, maxB: 4, choicesCount: 3, cooldownMs: 10000,
      maxWrongAttempts: 2, inputMode: "tap", voiceEnabled: true, gameMode: "manual_end",
      boosterEnabled: true, detailedQuestion: false, resetCooldownOnTap: false });
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get()).toEqual(DEFAULT_SETTINGS);
    const snapshot = handle.get(); snapshot.maxA = 1;
    expect(handle.get().maxA).toBe(5);
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
  });

  it.each([0, 1, 2, 3, 4, 5, 6])("migrates legacy version %s before init, preserving false and zero", async (schemaVersion) => {
    const raw = { schemaVersion, maxA: 0, maxB: 0, cooldownMs: 0, maxWrongAttempts: 0,
      voiceEnabled: false, boosterEnabled: false, autoBoosterLoop: true,
      gameMode: "manual_end", detailedQuestion: false, resetCooldownOnTap: false };
    const original = structuredClone(raw);
    const migrated = migrateLegacySettings(raw);
    expect(raw).toEqual(original);
    storage.setItem(LEGACY_KEY, JSON.stringify(raw));
    storage.setItem("unrelated", "keep");
    const handle = defineGameSettings(settingsDefinition);
    const facade = new SettingsStore(handle);
    const seen: number[] = [];
    const stop = handle.subscribe((next) => seen.push(next.cooldownMs));
    expect(handle.get()).toEqual(migrated);
    expect(facade.maxA).toBe(0);
    expect(facade.boosterEnabled).toBe(false);
    expect(facade.cooldownMs).toBe(schemaVersion < 3 ? 10000 : 0);
    expect(facade.gameMode).toBe(schemaVersion < 4 ? "continuous" : "manual_end");
    expect(seen).toEqual([schemaVersion < 3 ? 10000 : 0]);
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
    expect(storage.getItem("unrelated")).toBe("keep");
    expect(readState().generalGameSettings[gameId]).toEqual({ schemaVersion: 6, data: migrated });
    expect(operations.indexOf(`set:${STATE_KEY}`)).toBeLessThan(operations.indexOf(`remove:${LEGACY_KEY}`));
    await initializeConfig();
    expect(handle.get()).toEqual(migrated);
    expect(seen).toHaveLength(1);
    facade.destroy(); stop();
    _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get()).toEqual(migrated);
  });

  it("fills nullish fields and preserves the old manual mode without auto loop", () => {
    expect(migrateLegacySettings({ detailedQuestion: null, resetCooldownOnTap: null, autoBoosterLoop: false })).toEqual(DEFAULT_SETTINGS);
    expect(migrateLegacySettings({ schemaVersion: 6, detailedQuestion: true, resetCooldownOnTap: true })).toEqual({ ...DEFAULT_SETTINGS, detailedQuestion: true, resetCooldownOnTap: true });
  });

  it.each([1, 2, 3, 4, 5])("migrates versioned profile entries v%s one step at a time", (schemaVersion) => {
    defineGameSettings(settingsDefinition);
    const state = getProfilesState();
    state.generalGameSettings[gameId] = { schemaVersion, data: { ...DEFAULT_SETTINGS,
      autoBoosterLoop: true, gameMode: "continuous", cooldownMs: 0 } };
    storage.setItem(STATE_KEY, JSON.stringify(state));
    _resetProfilesStateForTesting();
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get().cooldownMs).toBe(schemaVersion < 3 ? 10000 : 0);
    expect(handle.get().gameMode).toBe("continuous");
    expect(Object.keys(handle.get()).sort()).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
  });

  it("rejects malformed edits without modifying memory or persisted state", () => {
    const handle = defineGameSettings(settingsDefinition);
    const previous = storage.getItem(STATE_KEY);
    for (const patch of [{ choicesCount: 4 }, { inputMode: "keyboard" }, { gameMode: "other" },
      { maxA: "5" }, { cooldownMs: -1 }, { voiceEnabled: "false" }, { maxB: Infinity }]) {
      expect(TrainAdditionSettingsSchema({ ...DEFAULT_SETTINGS, ...patch })).toBeInstanceOf(type.errors);
      expect(handle.set(patch as never, "general").isErr()).toBe(true);
    }
    expect(handle.get()).toEqual(DEFAULT_SETTINGS);
    expect(storage.getItem(STATE_KEY)).toBe(previous);
  });

  it("backs up invalid JSON and invalid schema before replacing the source", () => {
    for (const raw of ["{bad", JSON.stringify({ schemaVersion: 6, voiceEnabled: "false" }), "null", "[]"]) {
      values.clear(); operations.length = 0; _resetProfilesStateForTesting();
      storage.setItem(LEGACY_KEY, raw);
      expect(defineGameSettings(settingsDefinition).get()).toEqual(DEFAULT_SETTINGS);
      expect(storage.getItem(`${LEGACY_KEY}:invalid-backup`)).toBe(raw);
      expect(storage.getItem(LEGACY_KEY)).toBeNull();
      expect(operations.indexOf(`set:${LEGACY_KEY}:invalid-backup`)).toBeLessThan(operations.indexOf(`remove:${LEGACY_KEY}`));
    }
  });

  it("retains legacy on quota failure, reports failed writes, and retries on reload", () => {
    const raw = JSON.stringify({ schemaVersion: 6, cooldownMs: 0, boosterEnabled: false });
    storage.setItem(LEGACY_KEY, raw);
    rejectedWrite = STATE_KEY;
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get().cooldownMs).toBe(0);
    expect(storage.getItem(LEGACY_KEY)).toBe(raw);
    expect(storage.getItem(STATE_KEY)).toBeNull();
    expect(handle.set({ maxA: 8 }, "general").isErr()).toBe(true);
    rejectedWrite = undefined; _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    expect(reloaded.get().cooldownMs).toBe(0);
    expect(reloaded.get().maxA).toBe(5);
    expect(reloaded.get().boosterEnabled).toBe(false);
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
  });

  it("retains invalid source when backup fails and retries safely", () => {
    storage.setItem(LEGACY_KEY, "{bad"); rejectedWrite = `${LEGACY_KEY}:invalid-backup`;
    expect(defineGameSettings(settingsDefinition).get()).toEqual(DEFAULT_SETTINGS);
    expect(storage.getItem(LEGACY_KEY)).toBe("{bad");
    rejectedWrite = undefined; _resetProfilesStateForTesting();
    defineGameSettings(settingsDefinition);
    expect(storage.getItem(`${LEGACY_KEY}:invalid-backup`)).toBe("{bad");
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
  });

  it("preserves a saved destination after interruption between write and delete", () => {
    storage.setItem(LEGACY_KEY, JSON.stringify({ maxA: 8 })); interruptRemoval = true;
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get().maxA).toBe(8);
    expect(handle.set({ maxA: 6 }, "general").isOk()).toBe(true);
    interruptRemoval = false; _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get().maxA).toBe(6);
    expect(storage.getItem(LEGACY_KEY)).toBeNull();
    expect(operations.filter((op) => op === `set:${LEGACY_KEY}`)).toHaveLength(1);
  });

  it("separates scopes, subscriptions and resets across profile switches and reload", () => {
    const handle = defineGameSettings(settingsDefinition);
    const facade = new SettingsStore(handle);
    const first = getProfilesState().activeProfileId!;
    const second = createProfile({ name: "Second" }).id;
    setProfilesUiEnabled(true);
    expect(handle.set({ maxA: 6, cooldownMs: 4000 }, "general").isOk()).toBe(true);
    setActiveProfile(second);
    expect(handle.set({ maxA: 9, voiceEnabled: false }, "profile").isOk()).toBe(true);
    const seen: number[] = [];
    const stop = handle.subscribe((value) => seen.push(value.maxA));
    expect(facade.maxA).toBe(9);
    expect(handle.getOverride()).toEqual({ maxA: 9, voiceEnabled: false });
    expect(facade.set({ cooldownMs: 0 }, "general").isOk()).toBe(true);
    expect(handle.getGeneral().maxA).toBe(6);
    expect(handle.getGeneral().voiceEnabled).toBe(true);
    const writesBefore = operations.length;
    handle.get(); handle.getGeneral(); facade.toJSON();
    expect(operations).toHaveLength(writesBefore);
    const beforeSwitch = operations.length;
    setActiveProfile(first); expect(facade.maxA).toBe(6);
    // החלפת פרופיל שומרת state ומסירה את מראת המחזק הישנה; המינוי אינו מוסיף כתיבה.
    expect(operations.slice(beforeSwitch)).toEqual([`set:${STATE_KEY}`, "remove:learn-booster-config"]);
    setActiveProfile(second); expect(facade.maxA).toBe(9);
    expect(handle.clearOverride("maxA").isOk()).toBe(true);
    expect(facade.maxA).toBe(6);
    expect(handle.overriddenKeys()).toEqual(["voiceEnabled"]);
    expect(facade.reset("profile").isOk()).toBe(true);
    expect(handle.get()).toEqual(DEFAULT_SETTINGS);
    expect(handle.getGeneral().cooldownMs).toBe(0);
    stop(); facade.destroy();
    _resetProfilesStateForTesting();
    const reloaded = defineGameSettings(settingsDefinition);
    expect(getProfilesState().activeProfileId).toBe(second);
    expect(reloaded.get()).toEqual(DEFAULT_SETTINGS);
    expect(reloaded.clearOverride().isOk()).toBe(true);
    expect(reloaded.get().cooldownMs).toBe(0);
    expect(reloaded.set(DEFAULT_SETTINGS, "general").isOk()).toBe(true);
    expect(reloaded.get()).toEqual(DEFAULT_SETTINGS);
    expect(seen).toContain(9); expect(seen).toContain(6);
  });

  it("routes hidden profile edits to general without copying effective values", () => {
    const handle = defineGameSettings(settingsDefinition);
    setProfilesUiEnabled(true);
    expect(handle.set({ maxA: 8 }, "profile").isOk()).toBe(true);
    setProfilesUiEnabled(false);
    expect(handle.set({ boosterEnabled: false }, "profile").isOk()).toBe(true);
    expect(handle.getOverride()).toEqual({ maxA: 8 });
    expect(handle.getGeneral().maxA).toBe(5);
    expect(handle.getGeneral().boosterEnabled).toBe(false);
  });

  it("shares real initialization with booster disabled and preserves the cold profile config", async () => {
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.set({ boosterEnabled: false }, "general").isOk()).toBe(true);
    const config = { ...getDefaultBoosterConfig(), rewardType: "site" as const, turnsPerReward: 9 };
    const saved = createProfile({ name: "Saved", boosterConfig: config }); setActiveProfile(saved.id);
    _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get().boosterEnabled).toBe(false);
    const init = vi.spyOn(boosterService, "init");
    const first = initializeBooster();
    expect(initializeBooster()).toBe(first);
    await first;
    expect(initializeBooster()).toBe(first);
    expect(init).toHaveBeenCalledOnce();
    expect(getProfilesState().profiles[saved.id].boosterConfig.turnsPerReward).toBe(9);
    expect(handle.get().boosterEnabled).toBe(false);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type } from "arktype";
import { defineGameSettings } from "../../../../../packages/learn-booster-kit/src/lib/config/game-settings";
import {
  _resetProfilesStateForTesting,
  createProfile,
  getProfilesState,
  setActiveProfile,
  setProfilesUiEnabled,
  hydrateProfiles,
} from "../../../../../packages/learn-booster-kit/src/lib/config/profile-manager";
import {
  DEFAULT_SETTINGS,
  FindLetterSettingsSchema,
  migrateLegacySettings,
  settingsDefinition,
} from "./settings-schema";

const key = "learn-booster-profiles:v1";
const gameId = settingsDefinition.gameId;
const selection = {
  "hebrew-letters": { letters: ["ba", "ga"], vowels: ["hirik"] },
};

beforeEach(() => {
  localStorage.clear();
  _resetProfilesStateForTesting();
});
afterEach(() => {
  vi.restoreAllMocks();
  _resetProfilesStateForTesting();
  localStorage.clear();
});

describe("find-letter handle migration and scopes", () => {
  it("preserves legacy v2-v6 educational settings and zero/false values", () => {
    for (const schemaVersion of [2, 3, 4, 5, 6]) {
      const raw = {
        schemaVersion,
        gridSize: "2x3",
        activeGroups: ["rafe"],
        selectedLetterIds: ["ba", "ga"],
        selectedVowels: ["hirik"],
        contentSelections: selection,
        contentProviderId: "hebrew-letters",
        cooldownMs: 0,
        voiceEnabled: false,
        boosterEnabled: false,
        autoSpeakOnNewRound: false,
        avoidSimilar: false,
        questionsPerBoard: 2,
        boardsPerSet: 3,
      };
      const migrated = migrateLegacySettings(raw);
      expect(FindLetterSettingsSchema(migrated)).not.toBeInstanceOf(
        type.errors,
      );
      expect(migrated).toMatchObject({
        schemaVersion: 6,
        gridSize: "2x3",
        cooldownMs: 0,
        voiceEnabled: false,
        boosterEnabled: false,
        autoSpeakOnNewRound: false,
        avoidSimilar: false,
        questionsPerBoard: 2,
        boardsPerSet: 3,
      });
      expect(raw.schemaVersion).toBe(schemaVersion);
    }
  });
  it("rejects malformed field types through the real ArkType schema", () => {
    for (const patch of [
      { gridSize: "7x7" },
      { cooldownMs: -1 },
      { voiceEnabled: "false" },
      { questionsPerBoard: 1.5 },
      { boardsPerSet: 0 },
      { contentSelections: { bad: { letters: [4] } } },
    ]) {
      expect(
        FindLetterSettingsSchema({ ...DEFAULT_SETTINGS, ...patch }),
      ).toBeInstanceOf(type.errors);
    }
  });
  it("hydrates state v2 with two profiles synchronously before booster init and retains differences", () => {
    hydrateProfiles();
    const a = getProfilesState().activeProfileId!;
    const b = createProfile({ name: "Second" }).id;
    const state = getProfilesState();
    const old = {
      ...state,
      schemaVersion: 2,
      generalGameSettings: undefined,
      uiEnabled: true,
    };
    old.profiles[a].gameSettings = {
      [gameId]: {
        schemaVersion: 1,
        data: {
          ...DEFAULT_SETTINGS,
          gridSize: "2x3",
          contentSelections: selection,
        },
      },
    };
    old.profiles[b].gameSettings = {
      [gameId]: {
        schemaVersion: 6,
        data: {
          ...DEFAULT_SETTINGS,
          gridSize: "4x4",
          contentSelections: selection,
        },
      },
    };
    localStorage.setItem(key, JSON.stringify(old));
    localStorage.setItem("find-letter-tts-settings", "device-settings");
    _resetProfilesStateForTesting();
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get().gridSize).toBe("2x3");
    expect(handle.getGeneral().contentSelections).toEqual(selection);
    expect(
      getProfilesState().profiles[a].gameSettings?.[gameId],
    ).toBeUndefined();
    const seen: string[] = [];
    const stop = handle.subscribe((next) => seen.push(next.gridSize));
    setActiveProfile(b);
    expect(handle.getOverride()).toEqual({ gridSize: "4x4" });
    setActiveProfile(a);
    expect(seen).toEqual(["2x3", "4x4", "2x3"]);
    stop();
    expect(localStorage.getItem("find-letter-tts-settings")).toBe(
      "device-settings",
    );
    _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get().gridSize).toBe("2x3");
  });
  it("migrates and removes the private key only after persisting the general destination", () => {
    localStorage.setItem(
      settingsDefinition.legacyStorageKey,
      JSON.stringify({
        schemaVersion: 5,
        gridSize: "2x3",
        selectedLetterIds: ["ba", "ga"],
        selectedVowels: ["hirik"],
        voiceEnabled: false,
      }),
    );
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.get()).toMatchObject({
      gridSize: "2x3",
      voiceEnabled: false,
      contentSelections: selection,
    });
    expect(
      localStorage.getItem(settingsDefinition.legacyStorageKey),
    ).toBeNull();
    expect(
      JSON.parse(localStorage.getItem(key)!).generalGameSettings[gameId].data
        .gridSize,
    ).toBe("2x3");
    expect(defineGameSettings(settingsDefinition).get()).toEqual(handle.get());
  });
  it("does not overwrite a migrated destination when a legacy source remains after a crash", () => {
    const handle = defineGameSettings(settingsDefinition);
    expect(handle.set({ gridSize: "4x4" }, "general").isOk()).toBe(true);
    localStorage.setItem(
      settingsDefinition.legacyStorageKey,
      JSON.stringify({ schemaVersion: 6, gridSize: "2x3" }),
    );
    _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get().gridSize).toBe("4x4");
    expect(
      localStorage.getItem(settingsDefinition.legacyStorageKey),
    ).toBeNull();
  });
  it("backs up invalid JSON and retains the legacy key on a failed destination write for retry", () => {
    localStorage.setItem(settingsDefinition.legacyStorageKey, "{invalid");
    defineGameSettings(settingsDefinition);
    expect(
      localStorage.getItem(
        `${settingsDefinition.legacyStorageKey}:invalid-backup`,
      ),
    ).toBe("{invalid");
    _resetProfilesStateForTesting();
    localStorage.clear();
    const raw = JSON.stringify({ schemaVersion: 6, gridSize: "2x3" });
    localStorage.setItem(settingsDefinition.legacyStorageKey, raw);
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      name,
      value,
    ) {
      if (name === key) throw new Error("quota");
      original.call(this, name, value);
    });
    expect(defineGameSettings(settingsDefinition).get().gridSize).toBe("2x3");
    expect(localStorage.getItem(settingsDefinition.legacyStorageKey)).toBe(raw);
    vi.restoreAllMocks();
    _resetProfilesStateForTesting();
    expect(defineGameSettings(settingsDefinition).get().gridSize).toBe("2x3");
    expect(
      localStorage.getItem(settingsDefinition.legacyStorageKey),
    ).toBeNull();
  });
  it("keeps multi-axis selections a whole top-level override and isolates general edits", () => {
    const handle = defineGameSettings(settingsDefinition);
    const a = getProfilesState().activeProfileId!;
    const b = createProfile({ name: "Second" }).id;
    setProfilesUiEnabled(true);
    handle.set({ contentSelections: selection, gridSize: "2x3" }, "general");
    setActiveProfile(b);
    const override = {
      "hebrew-letters": { letters: ["a", "ba"], vowels: ["patah"] },
    };
    expect(handle.set({ contentSelections: override }, "profile").isOk()).toBe(
      true,
    );
    expect(handle.overriddenKeys()).toEqual(["contentSelections"]);
    expect(handle.set({ cooldownMs: 3500 }, "general").isOk()).toBe(true);
    expect(handle.getGeneral().contentSelections).toEqual(selection);
    expect(handle.get().contentSelections).toEqual(override);
    expect(handle.clearOverride("contentSelections").isOk()).toBe(true);
    expect(handle.get().contentSelections).toEqual(selection);
    setActiveProfile(a);
    expect(handle.get().cooldownMs).toBe(3500);
    setProfilesUiEnabled(false);
    expect(handle.set({ boardsPerSet: 4 }, "profile").isOk()).toBe(true);
    expect(handle.getGeneral().boardsPerSet).toBe(4);
  });
  it("returns an explicit error on failed save and does not retry a write via subscribe", () => {
    const handle = defineGameSettings(settingsDefinition);
    const seen: number[] = [];
    const stop = handle.subscribe((next) => seen.push(next.cooldownMs));
    const persisted = localStorage.getItem(key);
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementationOnce(() => {
        throw new Error("quota");
      });
    const result = handle.set({ cooldownMs: 4500 }, "general");
    expect(result.isErr()).toBe(true);
    expect(write).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(key)).toBe(persisted);
    expect(handle.set({ cooldownMs: 4500 }, "general").isOk()).toBe(true);
    expect(write).toHaveBeenCalledTimes(2);
    expect(seen.at(-1)).toBe(4500);
    stop();
  });
});

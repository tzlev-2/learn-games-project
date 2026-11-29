import { afterEach, expect, it, vi } from "vitest";
import { tick } from "svelte";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it("loads the real store before init without overwriting a hydrated profile with defaults", async () => {
  vi.resetModules();
  localStorage.clear();
  const manager = await import("../../../../../packages/learn-booster-kit/src/lib/config/profile-manager");
  const { DEFAULT_SETTINGS, settingsDefinition } =
    await import("./settings-schema");
  const { boosterService } = await import("learn-booster-kit");
  const init = vi.spyOn(boosterService, "init");
  manager._resetProfilesStateForTesting();
  manager.hydrateProfiles();
  const first = manager.getProfilesState().activeProfileId!;
  const second = manager.createProfile({ name: "Second" }).id;
  const state = manager.getProfilesState();
  const stored = {
    ...DEFAULT_SETTINGS,
    gridSize: "2x3",
    voiceEnabled: false,
    boosterEnabled: false,
    contentSelections: {
      "hebrew-letters": { letters: ["ba", "ga"], vowels: ["hirik"] },
    },
  };
  state.generalGameSettings[settingsDefinition.gameId] = {
    schemaVersion: 6,
    data: stored,
  };
  state.profiles[second].gameSettings = {
    [settingsDefinition.gameId]: {
      schemaVersion: 6,
      data: { gridSize: "4x4" },
    },
  };
  localStorage.setItem("learn-booster-profiles:v1", JSON.stringify(state));
  manager._resetProfilesStateForTesting();
  const write = vi.spyOn(Storage.prototype, "setItem");
  const { settings, settingsHandle, currentSelection, dataSnapshot } =
    await import("./settings.svelte");
  expect(settings.gridSize).toBe("2x3");
  expect(settings.boosterEnabled).toBe(false);
  expect(currentSelection()).toEqual(
    stored.contentSelections["hebrew-letters"],
  );
  expect(init).not.toHaveBeenCalled();
  await manager.initializeProfiles(state.profiles[first].boosterConfig);
  await tick();
  expect(dataSnapshot()).toEqual(stored);
  expect(settingsHandle.getGeneral()).toEqual(stored);
  for (const [key, value] of write.mock.calls) {
    if (key === "learn-booster-profiles:v1") {
      expect(
        JSON.parse(value).generalGameSettings[settingsDefinition.gameId].data,
      ).toEqual(stored);
    }
  }
  const count = write.mock.calls.length;
  await tick();
  expect(write).toHaveBeenCalledTimes(count);
  manager.setActiveProfile(second);
  expect(settings.gridSize).toBe("4x4");
  manager.setActiveProfile(first);
  expect(settings.gridSize).toBe("2x3");
  manager._resetProfilesStateForTesting();
});

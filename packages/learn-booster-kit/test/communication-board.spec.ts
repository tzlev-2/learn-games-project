// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { get, writable } from "svelte/store";
import { defineCommunicationBoardSettings } from "../src/lib/config/communication-board";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import { decodeBoosterConfig } from "../src/lib/config/config-validation";
import { runBoosterConfigMigrations } from "../src/lib/config/migrations";
import * as profiles from "../src/lib/config/profile-manager";
import { boosterService } from "../src/lib/booster-service";
import type { MediaOutcome, SiteBoosterControls } from "../src/types";

beforeEach(() => {
  localStorage.clear();
  profiles._resetProfilesStateForTesting();
  profiles.hydrateProfiles();
  profiles.setProfilesUiEnabled(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("לוח לפי משחק ופרופיל באותו מקור אמת", () => {
  it("ברירת מחדל, שתי דריסות, שינוי ברירת מחדל וביטול דריסה", () => {
    const settings = defineCommunicationBoardSettings("wordys-game");
    const a = profiles.getActiveProfile()!;
    expect(
      settings
        .set({ url: "https://board.example.com/s/default" }, "general")
        .isOk(),
    ).toBe(true);
    expect(
      settings.set({ url: "https://board.example.com/s/a" }, "profile").isOk(),
    ).toBe(true);
    const b = profiles.createProfile({ name: "B" });
    profiles.setActiveProfile(b.id);
    expect(settings.get().url).toBe("https://board.example.com/s/default");
    settings.set({ url: "https://board.example.com/s/b" }, "profile");
    settings.set({ url: "https://board.example.com/s/new-default" }, "general");
    expect(settings.get().url).toBe("https://board.example.com/s/b");
    profiles.setActiveProfile(a.id);
    expect(settings.get().url).toBe("https://board.example.com/s/a");
    expect(settings.clearOverride("url").isOk()).toBe(true);
    expect(settings.get().url).toBe("https://board.example.com/s/new-default");
    expect(localStorage.getItem("learn-booster-config")).toBeNull();
  });
  it("שומר reload/ייצוא/ייבוא ומבודד משחקים בלי לשנות את סף המחזק", () => {
    const original = profiles.getActiveProfile()!.boosterConfig;
    const settings = defineCommunicationBoardSettings("wordys-game");
    settings.set({ url: "https://board.example.com/s/a" }, "general");
    expect(defineCommunicationBoardSettings("lotto-game").get().url).toBe("");
    const exported = profiles.exportProfiles();
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    expect(defineCommunicationBoardSettings("wordys-game").get().url).toBe(
      "https://board.example.com/s/a",
    );
    localStorage.clear();
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    profiles.importProfiles(exported, { replace: true });
    expect(defineCommunicationBoardSettings("wordys-game").get().url).toBe(
      "https://board.example.com/s/a",
    );
    expect(profiles.getActiveProfile()!.boosterConfig).toEqual(original);
  });
  it("דוחה כתובת מסוכנת ואינו משנה את מסמך ההגדרות", () => {
    const settings = defineCommunicationBoardSettings("test");
    settings.set({ url: "https://board.example.com/s/a" }, "general");
    const before = localStorage.getItem("learn-booster-profiles:v1");
    for (const url of [
      "javascript:alert(1)",
      "http://example.com",
      "https://user:pass@example.com",
      "not-url",
    ])
      expect(settings.set({ url }, "general").isErr()).toBe(true);
    expect(localStorage.getItem("learn-booster-profiles:v1")).toBe(before);
  });
  it("פרוטוקול כבוי בברירת מחדל ומיגרציית v2 שומרת את כתובת האתר הקיימת", () => {
    const current = getDefaultBoosterConfig();
    expect(current.booster).toMatchObject({
      expectReady: false,
      readyTimeoutMs: 8000,
    });
    const raw = {
      ...current,
      schemaVersion: 2,
      booster: { siteUrl: "https://existing.example.com" },
    };
    const before = structuredClone(raw);
    expect(decodeBoosterConfig(raw)._unsafeUnwrap().value.booster).toEqual({
      siteUrl: "https://existing.example.com",
      expectReady: false,
      readyTimeoutMs: 8000,
    });
    expect(raw).toEqual(before);
    expect(runBoosterConfigMigrations(raw).schemaVersion).toBe(3);
    expect(decodeBoosterConfig({ ...raw, booster: null }).isErr()).toBe(true);
  });
  it("ממגר גם טיוטה שמורה וייצוא profiles v3 עם מחזק v2", () => {
    const state = profiles.getProfilesState();
    const old = {
      ...getDefaultBoosterConfig(),
      schemaVersion: 2,
      booster: { siteUrl: "https://old.example.com" },
    };
    const raw = {
      ...state,
      profiles: Object.fromEntries(
        Object.entries(state.profiles).map(([id, profile]) => [
          id,
          { ...profile, boosterConfig: old },
        ]),
      ),
      dirtyBoosterConfig: old,
    };
    localStorage.setItem("learn-booster-profiles:v1", JSON.stringify(raw));
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    expect(profiles.getProfilesRecoveryError()).toBeUndefined();
    expect(profiles.getActiveProfile()!.boosterConfig.schemaVersion).toBe(3);
    // חוזה dev מנקה טיוטה בטעינה; הסכמה הישנה עדיין חייבת לעבור פענוח בלי לאבד את המקור.
    expect(profiles.getProfilesState().dirtyBoosterConfig).toBeNull();
    expect(Object.keys(localStorage).some(key => key.includes(":raw-backup:") && localStorage.getItem(key) === JSON.stringify(raw))).toBe(true);
    const payload = {
      schemaVersion: 3,
      profiles: Object.values(raw.profiles),
      generalGameSettings: {},
      activeProfileId: state.activeProfileId,
      uiEnabled: true,
    };
    const before = structuredClone(payload);
    profiles.importProfiles(payload);
    expect(profiles.getActiveProfile()!.boosterConfig.booster.siteUrl).toBe(
      "https://old.example.com",
    );
    expect(payload).toEqual(before);
  });
  it("שירות המחזק לוכד את כתובת הפרופיל בכל מחזור ומשתמש באותו טיימר", async () => {
    vi.useFakeTimers();
    await boosterService.init("board-service-test");
    const settings = defineCommunicationBoardSettings("board-service-test");
    const a = profiles.getActiveProfile()!;
    settings.set({ url: "https://board.example.com/s/a" }, "profile");
    const b = profiles.createProfile({ name: "B" });
    profiles.setActiveProfile(b.id);
    settings.set({ url: "https://board.example.com/s/b" }, "profile");
    profiles.setActiveProfile(a.id);
    let listener: ((event: MediaOutcome) => void) | undefined;
    const urls: string[] = [];
    const controls: SiteBoosterControls = {
      setUrl: (url) => urls.push(url),
      getIframe: () => null,
      show: () => {
        listener?.({
          requestId: get(boosterService.rewardRequest)!.requestId,
          status: "playing",
        });
        boosterService.timer.start();
      },
      hide: () => {},
      toggle: () => {},
      modalHasHidden: writable(false),
      subscribeOutcome: (cb) => {
        listener = cb;
        return () => {
          listener = undefined;
        };
      },
    };
    const unregister = boosterService.registerSiteControls(controls);
    const config = {
      ...getDefaultBoosterConfig(),
      rewardType: "board" as const,
      rewardDisplayDurationMs: 1000,
    };
    const first = boosterService.triggerRewardResult(undefined, config);
    await vi.advanceTimersByTimeAsync(0);
    expect(
      get(boosterService.rewardRequest)!.configSnapshot.booster.siteUrl,
    ).toBe("https://board.example.com/s/a");
    profiles.setActiveProfile(b.id);
    await vi.advanceTimersByTimeAsync(1000);
    expect((await first).isOk()).toBe(true);
    const second = boosterService.triggerRewardResult(undefined, config);
    await vi.advanceTimersByTimeAsync(1000);
    expect((await second).isOk()).toBe(true);
    expect(urls).toEqual([
      "https://board.example.com/s/a",
      "https://board.example.com/s/b",
    ]);
    expect(config.booster.siteUrl).toBe("");
    unregister();
  });
});

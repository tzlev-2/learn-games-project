// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { get, writable } from "svelte/store";
import { type } from "arktype";
import { defineGameSettings } from "../src/lib/config/game-settings";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import { DEFAULT_BOARD_URL } from "../src/lib/config/board-url";
import { decodeBoosterConfig } from "../src/lib/config/config-validation";
import { runBoosterConfigMigrations } from "../src/lib/config/migrations";
import * as profiles from "../src/lib/config/profile-manager";
import * as manager from "../src/lib/config/config-manager";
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

const boardConfig = (boardUrl = "") => ({
  ...getDefaultBoosterConfig(),
  rewardType: "board" as const,
  rewardDisplayDurationMs: 1000,
  booster: {
    ...getDefaultBoosterConfig().booster,
    boardUrl,
    siteUrl: "https://existing.example.com",
  },
});

describe("לוח משותף לפרופיל התלמיד בכל המשחקים", () => {
  it("שני משחקים קוראים כתובת אחת לכל תלמיד, בלי מסמך נלווה או ברירת מחדל למשחק", () => {
    const game = (gameId: string) =>
      defineGameSettings({
        gameId,
        defaults: { choices: 4 },
        schema: type({ choices: "number" }),
        currentVersion: 1,
        migrate: (value) => value,
      });
    const firstGame = game("first-game");
    const secondGame = game("second-game");
    const a = profiles.getActiveProfile()!;
    profiles.saveActiveProfileBoosterConfigResult(
      boardConfig("https://board.example.com/s/a"),
    );
    const b = profiles.createProfile({
      name: "B",
      boosterConfig: boardConfig("https://board.example.com/s/b"),
    });
    for (const [id, suffix] of [
      [a.id, "a"],
      [b.id, "b"],
    ]) {
      profiles.setActiveProfile(id);
      firstGame.set({ choices: 5 }, "general");
      secondGame.set({ choices: 6 }, "profile");
      expect(profiles.getActiveProfile()!.boosterConfig.booster.boardUrl).toBe(
        `https://board.example.com/s/${suffix}`,
      );
    }
    const state = profiles.getProfilesState();
    expect(
      Object.keys(state.generalGameSettings).some((key) =>
        key.includes("communication-board"),
      ),
    ).toBe(false);
    expect(Object.keys(localStorage)).toEqual(["learn-booster-profiles:v1"]);
  });
  it("שומר reload/ייצוא/ייבוא בלי לפגוע בכתובת האתר, בסף או בלוח של תלמיד אחר", () => {
    const a = profiles.getActiveProfile()!;
    profiles.saveActiveProfileBoosterConfigResult(
      boardConfig("https://board.example.com/s/a"),
    );
    const b = profiles.createProfile({
      name: "B",
      boosterConfig: boardConfig("https://board.example.com/s/b"),
    });
    const exported = profiles.exportProfiles();
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    expect(profiles.getActiveProfile()!.boosterConfig).toEqual(
      boardConfig("https://board.example.com/s/a"),
    );
    localStorage.clear();
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    profiles.importProfiles(exported, { replace: true });
    profiles.setActiveProfile(b.id);
    expect(profiles.getActiveProfile()!.boosterConfig).toEqual(
      boardConfig("https://board.example.com/s/b"),
    );
    profiles.setActiveProfile(a.id);
    expect(profiles.getActiveProfile()!.boosterConfig).toEqual(
      boardConfig("https://board.example.com/s/a"),
    );
  });
  it("דוחה כתובת מסוכנת דרך כותב הפרופיל הקיים, בלי לשנות אחסון", async () => {
    manager.loadConfigFromStorage();
    const before = localStorage.getItem("learn-booster-profiles:v1");
    for (const boardUrl of [
      "javascript:alert(1)",
      "http://example.com",
      "https://user:pass@example.com",
      "not-url",
    ])
      expect(
        (await manager.updateConfigResult(boardConfig(boardUrl))).isErr(),
      ).toBe(true);
    expect(localStorage.getItem("learn-booster-profiles:v1")).toBe(before);
  });
  it.each([1, 2, 3])(
    "ממגר v%i בלי לשנות siteUrl/פרוטוקול ובלי לייבא כתובת ברירת מחדל למשחק",
    (schemaVersion) => {
      const raw = {
        ...boardConfig(),
        schemaVersion,
        booster: {
          siteUrl: "https://existing.example.com",
          ...(schemaVersion === 3
            ? { expectReady: true, readyTimeoutMs: 4000 }
            : {}),
        },
      };
      const before = structuredClone(raw);
      const expected = {
        siteUrl: "https://existing.example.com",
        boardUrl: "",
        expectReady: schemaVersion === 3,
        readyTimeoutMs: schemaVersion === 3 ? 4000 : 8000,
      };
      expect(decodeBoosterConfig(raw)._unsafeUnwrap().value.booster).toEqual(
        expected,
      );
      expect(runBoosterConfigMigrations(raw)).toMatchObject({
        schemaVersion: 4,
        booster: expected,
      });
      expect(raw).toEqual(before);
      expect(decodeBoosterConfig({ ...raw, booster: null }).isErr()).toBe(true);
    },
  );
  it("טוען profiles v3 עם מחזק v3 ומייבא אותו בלי לאבד את המקור או דגלי הפרוטוקול", () => {
    const state = profiles.getProfilesState();
    const old = {
      ...boardConfig(),
      schemaVersion: 3,
      booster: {
        siteUrl: "https://old.example.com",
        expectReady: true,
        readyTimeoutMs: 4000,
      },
    };
    const raw = {
      ...state,
      profiles: Object.fromEntries(
        Object.entries(state.profiles).map(([id, p]) => [
          id,
          { ...p, boosterConfig: old },
        ]),
      ),
      dirtyBoosterConfig: old,
    };
    localStorage.setItem("learn-booster-profiles:v1", JSON.stringify(raw));
    profiles._resetProfilesStateForTesting();
    profiles.hydrateProfiles();
    expect(profiles.getProfilesRecoveryError()).toBeUndefined();
    expect(profiles.getActiveProfile()!.boosterConfig).toMatchObject({
      schemaVersion: 4,
      booster: { boardUrl: "", expectReady: true, readyTimeoutMs: 4000 },
    });
    expect(profiles.getProfilesState().dirtyBoosterConfig).toBeNull();
    expect(
      Object.keys(localStorage).some(
        (key) =>
          key.includes(":raw-backup:") &&
          localStorage.getItem(key) === JSON.stringify(raw),
      ),
    ).toBe(true);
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
  it.each(["", "   "])(
    "לוח חסר (%j) פותח את המסך הראשי של הלוח, בלי לכתוב אותו לפרופיל וללא fallback לאתר",
    async (boardUrl) => {
      vi.useFakeTimers();
      await boosterService.init();
      profiles.saveActiveProfileBoosterConfigResult(boardConfig(boardUrl));
      manager.loadConfigFromStorage();
      const urls: string[] = [];
      let listener: ((event: MediaOutcome) => void) | undefined;
      const unregister = boosterService.registerSiteControls({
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
      });
      const reward = boosterService.triggerRewardResult();
      await vi.advanceTimersByTimeAsync(1000);
      expect((await reward)._unsafeUnwrap().reason).toBe("duration-ended");
      expect(urls).toEqual([DEFAULT_BOARD_URL]);
      expect(profiles.getActiveProfile()!.boosterConfig.booster).toMatchObject({
        boardUrl,
        siteUrl: "https://existing.example.com",
      });
      unregister();
    },
  );
  it("שירות המחזק לוכד את כתובת התלמיד בכל מחזור ומשאיר siteUrl שמור ללא שינוי", async () => {
    vi.useFakeTimers();
    await boosterService.init();
    const a = profiles.getActiveProfile()!;
    profiles.saveActiveProfileBoosterConfigResult(
      boardConfig("https://board.example.com/s/a"),
    );
    const b = profiles.createProfile({
      name: "B",
      boosterConfig: boardConfig("https://board.example.com/s/b"),
    });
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
    manager.loadConfigFromStorage();
    const first = boosterService.triggerRewardResult();
    await vi.advanceTimersByTimeAsync(0);
    expect(
      get(boosterService.rewardRequest)!.configSnapshot.booster.siteUrl,
    ).toBe("https://board.example.com/s/a");
    profiles.setActiveProfile(b.id);
    manager.loadConfigFromStorage();
    expect(
      get(boosterService.rewardRequest)!.configSnapshot.booster.siteUrl,
    ).toBe("https://board.example.com/s/a");
    await vi.advanceTimersByTimeAsync(1000);
    expect((await first).isOk()).toBe(true);
    const second = boosterService.triggerRewardResult();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await second).isOk()).toBe(true);
    expect(urls).toEqual([
      "https://board.example.com/s/a",
      "https://board.example.com/s/b",
    ]);
    expect(profiles.getActiveProfile()!.boosterConfig.booster.siteUrl).toBe(
      "https://existing.example.com",
    );
    unregister();
  });
});

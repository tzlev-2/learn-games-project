// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";
import { type } from "arktype";
import GameSettingsPageFixture from "./fixtures/GameSettingsPageFixture.svelte";
import { defineGameSettings } from "../src/lib/config/game-settings";
import { runBoosterConfigMigrations } from "../src/lib/config/migrations";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import { DEFAULT_BOARD_URL } from "../src/lib/config/board-url";
import * as profiles from "../src/lib/config/profile-manager";
import * as manager from "../src/lib/config/config-manager";
import { language } from "../src/ui/language";

vi.mock("../src/lib/fully-kiosk/get-app-list", () => ({
  getAppsList: async () => [],
}));
let instance: ReturnType<typeof mount> | undefined;
const config = () => ({
  ...getDefaultBoosterConfig(),
  rewardType: "board" as const,
});
async function settle() {
  await tick();
  await tick();
  flushSync();
}
function render(basePath = "/games/passcode", initialConfig = config()) {
  const settings = defineGameSettings({
    gameId: "board-page",
    defaults: { cooldownMs: 3000, choices: 4 },
    schema: type({ cooldownMs: "number", choices: "number" }),
    currentVersion: 1,
    migrate: (value) => value,
  });
  instance = mount(GameSettingsPageFixture, {
    target: document.body,
    props: { settings, config: initialConfig, basePath },
  });
  flushSync();
}
function change(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)!;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  flushSync();
}
beforeEach(async () => {
  vi.useFakeTimers();
  localStorage.clear();
  profiles._resetProfilesStateForTesting();
  profiles.hydrateProfiles(config());
  profiles.setProfilesUiEnabled(true);
  await manager.updateConfig(config());
  vi.stubGlobal(
    "fetch",
    vi.fn().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            status: "login-required",
            reason: "login-redirect",
          }),
        ),
    ),
  );
});
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("כתובת לוח במסך הקיט", () => {
  it("שומר בפרופיל הפעיל בכל היקף, מציג לוח חסר ומעביר את הכתובת למשחק שני", async () => {
    const a = profiles.getActiveProfile()!;
    const b = profiles.createProfile({ name: "B", boosterConfig: config() });
    render();
    expect(document.body.textContent).toContain(language.booster.boardMissing);
    change("#communicationBoardUrl", "https://board.example.com/s/a");
    await vi.advanceTimersByTimeAsync(1100);
    await settle();
    expect(profiles.getActiveProfile()!.boosterConfig.booster.boardUrl).toBe(
      "https://board.example.com/s/a",
    );
    const scope = [
      ...document.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    ];
    scope[1].click();
    flushSync();
    expect(
      document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value,
    ).toBe("https://board.example.com/s/a");
    const select = document.querySelector<HTMLSelectElement>(
      ".profile-bar select",
    )!;
    select.value = b.id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    await vi.advanceTimersByTimeAsync(1);
    await settle();
    expect(profiles.getProfilesState().activeProfileId).toBe(b.id);
    expect(
      document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value,
    ).toBe("");
    expect(document.body.textContent).toContain(language.booster.boardMissing);
    change("#communicationBoardUrl", "https://board.example.com/s/b");
    await vi.advanceTimersByTimeAsync(1100);
    await settle();
    expect(profiles.getActiveProfile()!.boosterConfig.booster.boardUrl).toBe(
      "https://board.example.com/s/b",
    );
    await unmount(instance!);
    instance = undefined;
    document.body.innerHTML = "";
    profiles.setActiveProfile(a.id);
    await manager.updateConfig(profiles.getActiveProfile()!.boosterConfig);
    const secondGame = defineGameSettings({
      gameId: "second-board-page",
      defaults: { cooldownMs: 3000, choices: 4 },
      schema: type({ cooldownMs: "number", choices: "number" }),
      currentVersion: 1,
      migrate: (value) => value,
    });
    instance = mount(GameSettingsPageFixture, {
      target: document.body,
      props: {
        settings: secondGame,
        config: profiles.getActiveProfile()!.boosterConfig,
        basePath: "/games/lotto",
      },
    });
    flushSync();
    expect(
      document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value,
    ).toBe("https://board.example.com/s/a");
    expect(profiles.getProfilesState().generalGameSettings).toEqual({});
    expect(Object.keys(localStorage)).toEqual(["learn-booster-profiles:v1"]);
  });
  it("ללא כתובת בודק את ההטמעה של המסך הראשי ומציע בו התחברות", async () => {
    render();
    await vi.advanceTimersByTimeAsync(350);
    await settle();
    const checked = new URL(
      String(vi.mocked(fetch).mock.calls[0][0]),
      "https://games.example.com",
    );
    expect(checked.searchParams.get("url")).toBe(DEFAULT_BOARD_URL);
    expect(document.body.textContent).toContain(language.embed.login);
    expect(
      document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value,
    ).toBe("");
  });
  it("שומר חיווי יכולות Fully חסרות גם כששמירה אוטומטית בודקת שוב את אותה כתובת", async () => {
    vi.stubGlobal("fully", { getBooleanSetting: () => "false" });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render();
    change("#communicationBoardUrl", "https://board.example.com/s/a");
    await vi.advanceTimersByTimeAsync(350);
    await settle();
    const button = () =>
      [
        ...document.querySelectorAll<HTMLButtonElement>(".embed-check button"),
      ].find((b) => b.textContent?.trim() === language.embed.login)!;
    button().click();
    flushSync();
    expect(document.body.textContent).toContain(
      language.embed.tabNavigationRequired,
    );
    await vi.advanceTimersByTimeAsync(1300);
    await settle();
    expect(vi.mocked(fetch).mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(document.body.textContent).toContain(
      language.embed.tabNavigationRequired,
    );
    expect(open).not.toHaveBeenCalled();
  });
  it("שמירה אוטומטית אינה מאפשרת טאב התחברות שני; בדיקה חוזרת מפורשת מאפשרת ניסיון נוסף", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render();
    change("#communicationBoardUrl", "https://board.example.com/s/a");
    await vi.advanceTimersByTimeAsync(350);
    await settle();
    const button = () =>
      [
        ...document.querySelectorAll<HTMLButtonElement>(".embed-check button"),
      ].find((b) => b.textContent?.trim() === language.embed.login)!;
    button().click();
    flushSync();
    expect(button().disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(1300);
    await settle();
    expect(button().disabled).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
    [...document.querySelectorAll<HTMLButtonElement>(".embed-check button")]
      .find((b) => b.textContent?.trim() === language.embed.recheck)!
      .click();
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    await settle();
    expect(button().disabled).toBe(false);
  });
  it("מיגרציה עם סדר מפתחות שונה נשמרת פעם אחת ומאפשרת החלפת תלמיד", async () => {
    const migrated = runBoosterConfigMigrations({
      ...config(),
      schemaVersion: 3,
      booster: {
        siteUrl: "https://existing.example.com",
        expectReady: false,
        readyTimeoutMs: 8000,
      },
    });
    profiles.saveActiveProfileBoosterConfigResult(migrated);
    manager.loadConfigFromStorage();
    const b = profiles.createProfile({ name: "B", boosterConfig: config() });
    const saves = vi.spyOn(manager, "updateConfig");
    render("/games/passcode", migrated);
    change("#communicationBoardUrl", "https://board.example.com/s/a");
    await vi.advanceTimersByTimeAsync(3500);
    await settle();
    expect(saves).toHaveBeenCalledTimes(1);
    expect(profiles.getProfilesState().dirtyBoosterConfig).toBeNull();
    const select = document.querySelector<HTMLSelectElement>(
      ".profile-bar select",
    )!;
    select.value = b.id;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    await vi.advanceTimersByTimeAsync(1);
    await settle();
    expect(profiles.getProfilesState().activeProfileId).toBe(b.id);
  });
  it("שומר שינוי מחזק גם כשהבדיקה דורשת כניסה; בבנייה עצמאית מדלג בשקט", async () => {
    render();
    change("#communicationBoardUrl", "https://board.example.com/s/default");
    await vi.advanceTimersByTimeAsync(350);
    await settle();
    expect(document.body.textContent).toContain(language.embed.loginRequired);
    change("#displayTime", "7");
    await vi.advanceTimersByTimeAsync(1100);
    await settle();
    expect(
      profiles.getActiveProfile()!.boosterConfig.rewardDisplayDurationMs,
    ).toBe(7000);
    await unmount(instance!);
    instance = undefined;
    document.body.innerHTML = "";
    const fetcher = vi.mocked(globalThis.fetch);
    fetcher.mockClear();
    render("");
    await vi.advanceTimersByTimeAsync(1500);
    await settle();
    expect(fetcher).not.toHaveBeenCalled();
    expect(document.querySelector(".embed-check")).toBeNull();
  });
});

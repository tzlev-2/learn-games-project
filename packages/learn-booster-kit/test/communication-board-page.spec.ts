// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, tick, unmount } from "svelte";
import { type } from "arktype";
import GameSettingsPageFixture from "./fixtures/GameSettingsPageFixture.svelte";
import { defineGameSettings } from "../src/lib/config/game-settings";
import { defineCommunicationBoardSettings } from "../src/lib/config/communication-board";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import * as profiles from "../src/lib/config/profile-manager";
import * as manager from "../src/lib/config/config-manager";
import { language } from "../src/ui/language";

vi.mock("../src/lib/fully-kiosk/get-app-list", () => ({ getAppsList: async () => [] }));
let instance: ReturnType<typeof mount> | undefined;
const config = () => ({ ...getDefaultBoosterConfig(), rewardType: "board" as const });
const board = () => defineCommunicationBoardSettings("board-page");
async function settle() { await tick(); await tick(); flushSync(); }
function render(basePath = "/games/passcode") {
  const settings = defineGameSettings({ gameId: "board-page", defaults: { cooldownMs: 3000, choices: 4 }, schema: type({ cooldownMs: "number", choices: "number" }), currentVersion: 1, migrate: value => value });
  instance = mount(GameSettingsPageFixture, { target: document.body, props: { settings, config: config(), basePath } }); flushSync();
}
function change(selector: string, value: string) {
  const input = document.querySelector<HTMLInputElement>(selector)!; input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); flushSync();
}
beforeEach(async () => {
  vi.useFakeTimers(); localStorage.clear(); profiles._resetProfilesStateForTesting(); profiles.hydrateProfiles(config()); profiles.setProfilesUiEnabled(true); await manager.updateConfig(config());
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "login-required", reason: "login-redirect" }))));
});
afterEach(async () => { if (instance) await unmount(instance); instance = undefined; document.body.innerHTML = ""; vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("כתובת לוח במסך הקיט", () => {
  it("מכבד מתג היקף, ירושה ודריסות שונות בשני פרופילים", async () => {
    const a = profiles.getActiveProfile()!; const b = profiles.createProfile({ name: "B", boosterConfig: config() });
    render();
    change("#communicationBoardUrl", "https://board.example.com/s/default");
    expect(board().getGeneral().url).toBe("https://board.example.com/s/default"); expect(board().getOverride()).toEqual({});
    const scope = [...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')]; scope[1].click(); flushSync();
    change("#communicationBoardUrl", "https://board.example.com/s/a");
    expect(board().getOverride().url).toBe("https://board.example.com/s/a");
    const select = document.querySelector<HTMLSelectElement>(".profile-bar select")!; select.value = b.id; select.dispatchEvent(new Event("change", { bubbles: true })); await settle(); await vi.advanceTimersByTimeAsync(1); await settle();
    expect(profiles.getProfilesState().activeProfileId).toBe(b.id);
    expect(document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value).toBe("https://board.example.com/s/default");
    change("#communicationBoardUrl", "https://board.example.com/s/b");
    expect(board().get().url).toBe("https://board.example.com/s/b");
    profiles.setActiveProfile(a.id); await settle();
    expect(board().get().url).toBe("https://board.example.com/s/a");
    expect(document.querySelector<HTMLInputElement>("#communicationBoardUrl")!.value).toBe("https://board.example.com/s/a");
    const reset = document.querySelector<HTMLButtonElement>(`button[aria-label="${language.settings.clearFieldLabel}"]`)!; expect(reset).not.toBeNull(); reset.click(); flushSync();
    expect(board().get().url).toBe("https://board.example.com/s/default");
  });
  it("שומר שינוי מחזק גם כשהבדיקה דורשת כניסה; בבנייה עצמאית מדלג בשקט", async () => {
    render(); change("#communicationBoardUrl", "https://board.example.com/s/default"); await vi.advanceTimersByTimeAsync(350); await settle();
    expect(document.body.textContent).toContain(language.embed.loginRequired);
    change("#displayTime", "7"); await vi.advanceTimersByTimeAsync(1100); await settle();
    expect(profiles.getActiveProfile()!.boosterConfig.rewardDisplayDurationMs).toBe(7000);
    await unmount(instance!); instance = undefined; document.body.innerHTML = "";
    const fetcher = vi.mocked(globalThis.fetch); fetcher.mockClear(); render("");
    await vi.advanceTimersByTimeAsync(1500); await settle();
    expect(fetcher).not.toHaveBeenCalled(); expect(document.querySelector(".embed-check")).toBeNull();
  });
});

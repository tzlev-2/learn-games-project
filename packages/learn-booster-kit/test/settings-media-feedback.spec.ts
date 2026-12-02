// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, unmount, flushSync, tick } from "svelte";
import SettingsForm from "../src/ui/components/SettingsForm.svelte";
import { loadVideoUrlsResult } from "../src/lib/video/video-loader";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import * as profiles from "../src/lib/config/profile-manager";
import * as manager from "../src/lib/config/config-manager";
import { err, ok } from "../src/lib/result";
import { language } from "../src/ui/language";
vi.mock("../src/lib/video/video-loader", () => ({
  loadVideoUrlsResult: vi.fn(),
}));
vi.mock("../src/lib/fully-kiosk/get-app-list", () => ({
  getAppsList: async () => [],
}));
let instance: ReturnType<typeof mount<typeof SettingsForm>> | undefined;
async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
  flushSync();
}
function change(id: string, value: string) {
  const input = document.querySelector<HTMLInputElement | HTMLSelectElement>(
    id,
  )!;
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  flushSync();
}
beforeEach(async () => {
  localStorage.clear();
  profiles._resetProfilesStateForTesting();
  await manager.initializeConfig();
  vi.useFakeTimers();
  vi.mocked(loadVideoUrlsResult).mockReset();
  vi.mocked(loadVideoUrlsResult).mockResolvedValue(
    err({ kind: "network", summary: "Drive HTTP 403" }),
  );
});
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
});
function render() {
  const target = document.createElement("div");
  document.body.append(target);
  instance = mount(SettingsForm, {
    target,
    props: {
      config: { ...getDefaultBoosterConfig(), rewardType: "video" },
      embedded: true,
      showProfiles: false,
      handleShowVideo: () => {},
    },
  });
  flushSync();
  return instance;
}
describe("בדיקת וידאו נפרדת משמירה במסך המשותף", () => {
  it("מציג כשל Drive והצלחת שמירה בנפרד, ושינוי משך אינו בודק שוב סרטונים", async () => {
    const form = render();
    await advance(350);
    expect(
      document
        .querySelector('[data-media-status="error"]')
        ?.textContent?.trim(),
    ).toBe(language.settings.videoLoadError("Drive HTTP 403"));
    change("#displayTime", "42");
    expect(await form.saveProfile()).toBe(true);
    flushSync();
    expect(manager.getAllConfig().rewardDisplayDurationMs).toBe(42000);
    expect(
      document.querySelector('[data-media-status="error"]')?.textContent,
    ).toContain("Drive HTTP 403");
    expect(document.body.textContent).toContain(language.settings.saveSuccess);
    await advance(350);
    expect(loadVideoUrlsResult).toHaveBeenCalledTimes(1);
  });
  it("בודק שוב בהחלפת תיקייה ומתעלם מתוצאה ישנה שהושלמה מאוחר", async () => {
    let rejectOld:
      | ((result: Awaited<ReturnType<typeof loadVideoUrlsResult>>) => void)
      | undefined;
    vi.mocked(loadVideoUrlsResult).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          rejectOld = resolve;
        }),
    );
    render();
    await advance(350);
    vi.mocked(loadVideoUrlsResult).mockResolvedValue(
      ok({
        videos: [{ url: "https://example.test/a.mp4", mimeType: "video/mp4" }],
        source: "google-drive",
        fallback: false,
      }),
    );
    change("#folderId", "https://drive.google.com/drive/folders/newFolder");
    await advance(350);
    expect(
      document.querySelector('[data-media-status="ready"]'),
    ).not.toBeNull();
    rejectOld!(err({ kind: "network", summary: "late error" }));
    await advance(0);
    expect(
      document.querySelector('[data-media-status="ready"]'),
    ).not.toBeNull();
    expect(document.body.textContent).not.toContain("late error");
  });
  it("מציג שגיאת conflict של שמירה בנפרד משגיאת המדיה", async () => {
    const form = render();
    await advance(350);
    change("#displayTime", "42");
    localStorage.setItem("learn-booster-profiles:v1", "other-tab");
    expect(await form.saveProfile()).toBe(false);
    flushSync();
    expect(document.body.textContent).toContain(
      language.settings.saveConflictError,
    );
    expect(document.body.textContent).toContain(
      language.settings.videoLoadError("Drive HTTP 403"),
    );
    expect(localStorage.getItem("learn-booster-profiles:v1")).toBe("other-tab");
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { get, writable } from "svelte/store";
import { boosterService } from "../src/lib/booster-service";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import type { MediaOutcome, PlayerControls } from "../src/types";

beforeEach(async () => {
  localStorage.clear();
  await boosterService.init();
  vi.useFakeTimers();
});
afterEach(() => {
  window.fully = undefined;
  vi.useRealTimers();
});
const videoConfig = () => {
  const config = getDefaultBoosterConfig();
  config.video = {
    source: "local",
    videos: [{ url: "/valid.webm", mimeType: "video/webm" }],
  };
  config.rewardDisplayDurationMs = 1000;
  return config;
};
function control() {
  let listener: ((e: MediaOutcome) => void) | undefined;
  const unsubscribe = vi.fn(() => {
    listener = undefined;
  });
  const controls: PlayerControls = {
    show: vi.fn(() =>
      listener?.({
        requestId: get(boosterService.rewardRequest)!.requestId,
        status: "playing",
      }),
    ),
    hide: vi.fn(),
    toggle: vi.fn(),
    modalHasHidden: writable(false),
    subscribeOutcome: (fn) => {
      listener = fn;
      return unsubscribe;
    },
  };
  return { controls, emit: (e: MediaOutcome) => listener?.(e), unsubscribe };
}
describe("reward result on the existing service", () => {
  it("uses override snapshot, ignores stale outcomes, returns one completion and cleans listeners", async () => {
    const fixture = control();
    const unregister = boosterService.registerVideoControls(fixture.controls);
    const pending = boosterService.triggerRewardResult(
      undefined,
      videoConfig(),
    );
    await vi.advanceTimersByTimeAsync(0);
    const request = get(boosterService.rewardRequest)!;
    expect(request.configSnapshot.video.videos[0].url).toBe("/valid.webm");
    fixture.emit({
      requestId: "old",
      status: "error",
      error: { kind: "playback", summary: "stale" },
    });
    expect(
      (await boosterService.triggerRewardResult())._unsafeUnwrapErr().kind,
    ).toBe("conflict");
    boosterService.timer.start();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending)._unsafeUnwrap()).toEqual({
      requestId: request.requestId,
      reason: "duration-ended",
    });
    expect(fixture.unsubscribe).toHaveBeenCalledOnce();
    expect(get(boosterService.isRewardActive)).toBe(false);
    expect(get(boosterService.rewardRequest)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    unregister();
  });
  it("propagates an original player failure and permits explicit retry", async () => {
    const fixture = control();
    const unregister = boosterService.registerVideoControls(fixture.controls);
    const pending = boosterService.triggerRewardResult(
      undefined,
      videoConfig(),
    );
    await vi.advanceTimersByTimeAsync(0);
    const requestId = get(boosterService.rewardRequest)!.requestId;
    const error = {
      kind: "playback" as const,
      summary: "decode failure",
      cause: new Error("original"),
    };
    fixture.emit({ requestId, status: "error", error });
    expect((await pending)._unsafeUnwrapErr()).toMatchObject({
      kind: "media",
      cause: error,
    });
    expect(get(boosterService.isRewardActive)).toBe(false);
    const retry = boosterService.triggerRewardResult(undefined, videoConfig());
    await vi.advanceTimersByTimeAsync(0);
    fixture.controls.modalHasHidden.set(true);
    expect((await retry)._unsafeUnwrap().reason).toBe("closed");
    unregister();
  });
  it("rejects legacy unobservable controls in the new API while legacy still completes", async () => {
    const controls = control().controls;
    delete controls.subscribeOutcome;
    const unregister = boosterService.registerVideoControls(controls);
    expect(
      (
        await boosterService.triggerRewardResult(undefined, videoConfig())
      )._unsafeUnwrapErr().kind,
    ).toBe("unobservable-controls");
    const pending = boosterService.triggerReward(undefined, videoConfig());
    await vi.advanceTimersByTimeAsync(0);
    controls.modalHasHidden.set(true);
    await vi.advanceTimersByTimeAsync(2500);
    await expect(pending).resolves.toBeUndefined();
    unregister();
  });
  it("reports app launch failure and cleans app timers before a later duration completion", async () => {
    localStorage.setItem(
      "overlay-timer-settings",
      JSON.stringify({
        enabled: false,
        xPercent: 6,
        yPercent: 50,
        sizePx: 140,
      }),
    );
    // jsdom מתזמן storage event משל עצמו; מסיימים אותו לפני מדידת טיימרי השירות.
    await vi.advanceTimersByTimeAsync(0);
    const startApplication = vi.fn(() => {
      throw new Error("launch failed");
    });
    const bringToForeground = vi.fn();
    const fully = {
      startApplication,
      bringToForeground,
      getStringSetting: vi.fn(),
      setStringSetting: vi.fn(),
      isInForeground: () => false,
    };
    const original = window.fully;
    window.fully = fully as unknown as NonNullable<Window["fully"]>;
    const app = { ...videoConfig(), rewardType: "app" as const };
    const failed = await boosterService.triggerRewardResult(undefined, app);
    expect(failed._unsafeUnwrapErr()).toMatchObject({
      kind: "media",
      cause: expect.any(Error),
    });
    expect(vi.getTimerCount()).toBe(0);
    startApplication.mockImplementation(() => undefined);
    const pending = boosterService.triggerRewardResult(undefined, app);
    await vi.advanceTimersByTimeAsync(3500);
    expect((await pending)._unsafeUnwrap().reason).toBe("duration-ended");
    expect(vi.getTimerCount()).toBe(0);
    expect(get(boosterService.isRewardActive)).toBe(false);
    window.fully = original;
  });
  it("returns timeout for a frozen player, unavailable for absent app API, and empty site source", async () => {
    const fixture = control();
    fixture.controls.show = vi.fn();
    const unregister = boosterService.registerVideoControls(fixture.controls);
    const pending = boosterService.triggerRewardResult(
      undefined,
      videoConfig(),
    );
    await vi.advanceTimersByTimeAsync(2100);
    expect((await pending)._unsafeUnwrapErr().kind).toBe("timeout");
    unregister();
    const app = { ...videoConfig(), rewardType: "app" as const };
    expect(
      (
        await boosterService.triggerRewardResult(undefined, app)
      )._unsafeUnwrapErr().kind,
    ).toBe("unavailable");
    const site = {
      ...videoConfig(),
      rewardType: "site" as const,
      booster: { siteUrl: "" },
    };
    expect(
      (
        await boosterService.triggerRewardResult(undefined, site)
      )._unsafeUnwrapErr().kind,
    ).toBe("empty-source");
  });
});

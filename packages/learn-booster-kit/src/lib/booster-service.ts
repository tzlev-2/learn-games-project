import { type } from "arktype";
import { err, ok, type Result } from "./result";
import { decodeBoosterConfig } from "./config/config-validation";
import { loadVideoUrlsResult } from "./video/video-loader";
import type {
  RewardRequest,
  RewardCompletion,
  RewardError,
  MediaOutcome,
} from "../types";
import { get, writable, readonly, type Writable } from "svelte/store";
import type {
  Config,
  GameConfig,
  PlayerControls,
  SiteBoosterControls,
  TimerController,
} from "../types";
import { initializeConfig, configStore } from "./config/config-manager";
import { createTimer } from "./utils/timer";
import { sleep } from "./utils/sleep";
import { log } from "./logger.svelte";
import {
  createRewardWatchdog,
  type WatchStateWatchOptions,
} from "./watchdog/reward-watchdog";
import { createOverlayChannel, sendCommand } from "./overlay/overlay-channel";
import { loadOverlaySettings } from "./overlay/overlay-settings";
import { defineCommunicationBoardSettings } from "./config/communication-board";

// גבול מכשיר: מאמתים רק את היכולות הנדרשות, בלי להניח שכל API הטאבלט קיים.
const FullyRewardApiSchema = type({
  startApplication: "Function",
  bringToForeground: "Function",
  getStringSetting: "Function",
  setStringSetting: "Function",
  "isInForeground?": "Function",
});
type FullyRewardApi = typeof FullyRewardApiSchema.infer;

const AFTER_REWARD_DELAY_MS = 2500;
const FULLY_POLL_INTERVAL_MS = 1000;
const WATCHDOG_GRACE_MS = 1000;

export type BoosterServiceInitialized = BoosterService & {
  config: Writable<Config>;
  timer: TimerController;
  isRewardActive: Writable<boolean>;
};

class BoosterService {
  // Internal singleton instance
  private static instance: BoosterService;

  private configStore: Writable<Config>;
  private timerController: TimerController;

  // UI Controls (Registered by BoosterContainer)
  private videoControls?: PlayerControls;
  private siteControls?: SiteBoosterControls;
  private settingsControls?: { show: () => void; hide: () => void };

  // Overlay
  private overlayChannel: BroadcastChannel | null = null;
  private overlayConfigured = false;

  // State
  private rewardActiveStore = writable(false);
  private activeRewardSessionId = 0;
  private nextRewardId = 0;
  private requestStore = writable<RewardRequest | null>(null);
  public readonly rewardRequest = readonly(this.requestStore);
  private failReward?: (error: RewardError) => void;
  private rewardWatchdog = createRewardWatchdog({
    isSessionActive: (sessionId) => this.activeRewardSessionId === sessionId,
    onTimeout: (payload) => {
      console.error(
        "[learn-booster][watchdog] Reward timeout detected",
        payload,
      );
      log("Reward watchdog timeout", payload);
      this.failReward?.({
        kind: "timeout",
        summary: "Reward watchdog timed out",
      });
    },
    onLog: (message, payload) => {
      if (typeof payload === "undefined") {
        log(message);
        return;
      }

      log(message, payload);
    },
  });

  private constructor() {
    this.configStore = configStore;
    this.timerController = createTimer();
  }

  public static getInstance(): BoosterService {
    if (!BoosterService.instance) {
      BoosterService.instance = new BoosterService();
    }
    return BoosterService.instance;
  }

  private initialized = false;

  private ensureInitialized(): asserts this is BoosterServiceInitialized {
    if (this.initialized) return;
    throw new Error(
      "BoosterService not initialized. Call boosterService.init() first.",
    );
  }

  private initPromise?: Promise<BoosterServiceInitialized>;
  private boardGameId?: string;
  private boardSettings?: ReturnType<typeof defineCommunicationBoardSettings>;
  public async init(gameId?: string): Promise<BoosterServiceInitialized> {
    if (gameId && gameId !== this.boardGameId) {
      this.boardGameId = gameId;
      this.boardSettings = defineCommunicationBoardSettings(gameId);
    }
    if (this.initialized) {
      this.registerGlobalWatchdogTools();
      return this as BoosterServiceInitialized;
    }
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      await initializeConfig();
      this.initialized = true;
      this.registerGlobalWatchdogTools();
      log("BoosterService initialized");
      return this as BoosterServiceInitialized;
    })().finally(() => {
      this.initPromise = undefined;
    });
    return this.initPromise;
  }

  private registerGlobalWatchdogTools() {
    if (typeof window === "undefined") return;

    window.GingimBoosterTools = window.GingimBoosterTools ?? {};
    window.GingimBoosterTools.watchdog = {
      logRemainingSeconds: () => this.rewardWatchdog.logRemainingSeconds(),
      getRemainingSeconds: () => this.rewardWatchdog.getRemainingSeconds(),
      watchStateUntilReturn: (options?: WatchStateWatchOptions) =>
        this.rewardWatchdog.watchStateUntilReturn(options),
    };
    window.GingimBoosterTools.overlay = {
      start: (durationMs = 30_000) =>
        sendCommand(this.getOverlayChannel(), {
          type: "start",
          durationMs,
          startedAtMs: Date.now(),
        }),
      stop: () =>
        sendCommand(this.getOverlayChannel(), {
          type: "stop",
          durationMs: 0,
          startedAtMs: 0,
        }),
    };
  }

  public get config(): Writable<Config> {
    this.ensureInitialized();
    return this.configStore;
  }

  public get timer(): TimerController {
    this.ensureInitialized();
    return this.timerController;
  }

  public get isRewardActive(): Writable<boolean> {
    this.ensureInitialized();
    return this.rewardActiveStore;
  }

  public registerVideoControls(controls: PlayerControls, requestId?: string) {
    this.ensureInitialized();
    this.videoControls = requestId ? { ...controls, requestId } : controls;
    const registered = this.videoControls;
    return () => {
      if (this.videoControls === registered) {
        this.videoControls = undefined;
        if (get(this.requestStore)?.requestId === registered.requestId)
          this.failReward?.({
            kind: "cancelled",
            summary: "Video controls destroyed",
          });
      }
    };
  }

  public registerSiteControls(
    controls: SiteBoosterControls,
    requestId?: string,
  ) {
    this.ensureInitialized();
    this.siteControls = requestId ? { ...controls, requestId } : controls;
    const registered = this.siteControls;
    return () => {
      if (this.siteControls === registered) {
        this.siteControls = undefined;
        if (get(this.requestStore)?.requestId === registered.requestId)
          this.failReward?.({
            kind: "cancelled",
            summary: "Site controls destroyed",
          });
      }
    };
  }

  public registerSettingsControls(controls: {
    show: () => void;
    hide: () => void;
  }) {
    this.ensureInitialized();
    this.settingsControls = controls;
  }

  public showSettings() {
    this.ensureInitialized();
    this.settingsControls?.show();
  }

  public hideSettings() {
    this.ensureInitialized();
    this.settingsControls?.hide();
  }

  public async triggerReward(
    gameConfig?: GameConfig,
    configOverride?: Config,
  ): Promise<void> {
    const result = await this.runReward(gameConfig, configOverride, false);
    if (result.isErr()) log("Error triggering reward", result.error);
  }

  /** תוצאה אמיתית מאותו מחזור שירות; controls ישנים נתמכים רק ב-adapter. */
  public triggerRewardResult(
    gameConfig?: GameConfig,
    configOverride?: Config,
  ): Promise<Result<RewardCompletion, RewardError>> {
    return this.runReward(gameConfig, configOverride, true);
  }

  private async runReward(
    gameConfig: GameConfig | undefined,
    configOverride: Config | undefined,
    observable: boolean,
  ): Promise<Result<RewardCompletion, RewardError>> {
    if (!this.initialized)
      return err({
        kind: "unavailable",
        summary: "Booster service not initialized",
      });
    if (get(this.rewardActiveStore))
      return err({ kind: "conflict", summary: "Another reward is active" });
    const decoded = decodeBoosterConfig(
      configOverride ?? get(this.configStore),
      false,
    );
    if (decoded.isErr())
      return err({
        kind: "validation",
        summary: decoded.error.summary,
        cause: decoded.error,
      });
    const config = decoded.value.value;
    if (config.rewardType === "board") {
      // snapshot בלבד: כתובת הלוח נשארת במסמך הכללי/דריסת הפרופיל, לא ב-siteUrl השמור.
      config.booster.siteUrl = this.boardSettings?.get().url ?? "";
    }
    const rewardSessionId = ++this.nextRewardId;
    const requestId = `reward-${rewardSessionId}`;
    this.activeRewardSessionId = rewardSessionId;
    this.rewardActiveStore.set(true);
    let controls: PlayerControls | SiteBoosterControls | undefined;
    let unsubscribeOutcome: (() => void) | undefined;
    let unsubscribeHidden: (() => void) | undefined;
    let registrationTimer: ReturnType<typeof setTimeout> | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let legacyPause = false;
    try {
      if (config.rewardType === "video" && !config.video.videos.length) {
        const videos = await loadVideoUrlsResult(config);
        if (videos.isErr())
          return err({
            kind:
              videos.error.kind === "empty-source"
                ? "empty-source"
                : videos.error.kind === "timeout"
                  ? "timeout"
                  : videos.error.kind === "cancelled"
                    ? "cancelled"
                    : "media",
            summary: videos.error.summary,
            cause: videos.error,
            requestId,
          });
        config.video.videos = videos.value.videos;
      }
      if ((config.rewardType === "site" || config.rewardType === "board") && !config.booster.siteUrl.trim())
        return err({ kind: "empty-source", summary: "No site URL", requestId });
      this.requestStore.set({
        requestId,
        configSnapshot: structuredClone(config),
      });
      if (config.rewardType === "app") {
        const reason = await this.handleAppReward(
          config,
          gameConfig?.delay,
          rewardSessionId,
        );
        return ok({ requestId, reason });
      }
      // ה-container רושם controls אחרי שהבקשה נרנדרה, גם כשסוג ה-override שונה.
      controls = await new Promise<PlayerControls | SiteBoosterControls>(
        (resolve, reject) => {
          const check = () => {
            const candidate =
              config.rewardType === "video"
                ? this.videoControls
                : this.siteControls;
            if (
              candidate &&
              (!candidate.requestId || candidate.requestId === requestId)
            )
              resolve(candidate);
          };
          check();
          poll = setInterval(check, 10);
          registrationTimer = setTimeout(
            () =>
              reject({
                kind: "unavailable-controls",
                summary: "Reward controls not registered",
                requestId,
              }),
            2000,
          );
        },
      );
      clearInterval(poll);
      clearTimeout(registrationTimer);
      if (observable && !controls.subscribeOutcome)
        return err({
          kind: "unobservable-controls",
          summary: "Controls do not report media outcomes",
          requestId,
        });
      if (gameConfig?.delay) await sleep(gameConfig.delay);
      const activeControls = controls;
      let observedPresentation = false;
      const failure = new Promise<never>((_, reject) => {
        this.failReward = reject;
        unsubscribeOutcome = activeControls.subscribeOutcome?.(
          (event: MediaOutcome) => {
            if (event.requestId !== requestId) return;
            // הודעת מורה מוצגת עד סוף הטיימר גם כשאין תוכן iframe זמין.
            if (event.status === "playing" || event.status === "login-required") observedPresentation = true;
            if (event.status === "error")
              reject({
                kind: "media",
                summary: event.error.summary,
                cause: event.error,
                requestId,
              });
          },
        );
      });
      if ("setUrl" in controls) controls.setUrl(config.booster.siteUrl);
      controls.modalHasHidden.set(false);
      this.timerController.configure(config.rewardDisplayDurationMs);
      const closed = new Promise<"closed">((resolve) => {
        unsubscribeHidden = activeControls.modalHasHidden.subscribe(
          (hidden) => {
            if (hidden) resolve("closed");
          },
        );
      });
      const done = this.timerController
        .onDone()
        .then(() => "duration-ended" as const);
      // שמירת השגיאה הסינכרונית של show באותו מסלול תוצאה.
      controls.show();
      this.rewardWatchdog.start({
        rewardType: config.rewardType,
        durationMs: config.rewardDisplayDurationMs,
        graceMs: WATCHDOG_GRACE_MS,
        timer: this.timerController,
        sessionId: rewardSessionId,
        modalHasHidden: controls.modalHasHidden,
      });
      const reason = await Promise.race([done, closed, failure]);
      if (observable && !observedPresentation && reason !== "closed")
        return err({
          kind: "timeout",
          summary: "Media never reported playing",
          requestId,
        });
      legacyPause = !observable;
      return ok({ requestId, reason });
    } catch (cause) {
      return err({ ...normalizeRewardError(cause), requestId });
    } finally {
      clearInterval(poll);
      clearTimeout(registrationTimer);
      unsubscribeOutcome?.();
      unsubscribeHidden?.();
      this.failReward = undefined;
      this.rewardWatchdog.stop();
      this.timerController.stop();
      try {
        controls?.hide();
      } catch (cause) {
        log("Reward cleanup failed", cause);
      }
      if (legacyPause) await sleep(AFTER_REWARD_DELAY_MS);
      this.requestStore.set(null);
      this.rewardActiveStore.set(false);
      this.activeRewardSessionId = 0;
    }
  }

  private ensureOverlayConfigured(fully: FullyRewardApi): void {
    if (this.overlayConfigured) return;
    try {
      if (!loadOverlaySettings().enabled) {
        log("Overlay timer disabled — skipping Web Overlay configuration");
        this.overlayConfigured = true;
        return;
      }
      const overlayUrl = `${window.location.origin}/overlay-timer`;
      const currentUrl = fully.getStringSetting("webOverlayUrl");
      if (currentUrl !== overlayUrl) {
        fully.setStringSetting("webOverlayUrl", overlayUrl);
        fully.setStringSetting("webOverlayVerticalAlignment", "bottom");
        log("Web Overlay configured:", overlayUrl);
      }
      this.overlayConfigured = true;
    } catch (e) {
      log("Failed to configure Web Overlay:", e);
    }
  }

  private getOverlayChannel(): BroadcastChannel {
    if (!this.overlayChannel) {
      this.overlayChannel = createOverlayChannel();
    }
    return this.overlayChannel;
  }

  private async handleAppReward(
    config: Config,
    delay?: number,
    rewardSessionId?: number,
  ): Promise<RewardCompletion["reason"]> {
    if (delay) await sleep(delay);
    const checked = FullyRewardApiSchema(
      typeof window !== "undefined" ? window.fully : undefined,
    );
    if (checked instanceof type.errors)
      throw {
        kind: "unavailable",
        summary: "Fully Kiosk reward API unavailable",
        cause: checked.summary,
      };
    const fully = checked;
    const packageName = config.app.packageName?.trim();
    if (!packageName)
      throw { kind: "empty-source", summary: "No app package defined" };
    this.ensureOverlayConfigured(fully);
    const overlayEnabled = loadOverlaySettings().enabled;
    let overlayStarted = false;
    let reason: RewardCompletion["reason"] = "duration-ended";
    let watcher: ReturnType<BoosterService["createFullyForegroundWatcher"]> =
      null;
    let cleanupVisibility: (() => void) | undefined;
    try {
      if (overlayEnabled) {
        await sendCommand(this.getOverlayChannel(), {
          type: "start",
          durationMs: config.rewardDisplayDurationMs,
          startedAtMs: Date.now(),
        });
        overlayStarted = true;
      }
      fully.startApplication(packageName);
      fully.bringToForeground(config.rewardDisplayDurationMs);
      this.timerController.configure(config.rewardDisplayDurationMs);
      const done = this.timerController.onDone();
      this.timerController.start();
      watcher = this.createFullyForegroundWatcher(fully);
      this.rewardWatchdog.start({
        rewardType: "app",
        durationMs: config.rewardDisplayDurationMs,
        graceMs: WATCHDOG_GRACE_MS,
        timer: this.timerController,
        sessionId: rewardSessionId ?? this.activeRewardSessionId,
        getExtraStatus: () => ({
          fullyDetected: true,
          ...watcher?.getStatus(),
        }),
      });
      const visibilityReturn = new Promise<void>((resolve) => {
        if (typeof document === "undefined") return;
        let sawHidden = document.visibilityState === "hidden";
        const onChange = () => {
          if (document.visibilityState === "hidden") sawHidden = true;
          else if (sawHidden) resolve();
        };
        document.addEventListener("visibilitychange", onChange);
        cleanupVisibility = () =>
          document.removeEventListener("visibilitychange", onChange);
      });
      const failure = new Promise<never>((_, reject) => {
        this.failReward = reject;
      });
      reason = await Promise.race([
        done.then(() => "duration-ended" as const),
        visibilityReturn.then(() => "returned" as const),
        failure,
        ...(watcher ? [watcher.promise.then(() => "returned" as const)] : []),
      ]);
      fully.bringToForeground();
    } finally {
      this.timerController.stop();
      this.rewardWatchdog.stop();
      watcher?.cancel();
      cleanupVisibility?.();
      if (overlayStarted)
        await sendCommand(this.getOverlayChannel(), {
          type: "stop",
          durationMs: 0,
          startedAtMs: 0,
        });
    }
    await sleep(AFTER_REWARD_DELAY_MS);
    return reason;
  }

  private createFullyForegroundWatcher(fullyApi: FullyRewardApi) {
    const isInForeground = fullyApi.isInForeground?.bind(fullyApi);
    if (!isInForeground) return null;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    let hasSeenBackground = false;
    let lastIsInForeground: boolean | null = null;

    const cancel = () => {
      if (intervalId) clearInterval(intervalId);
      intervalId = null;
    };

    const promise = new Promise<"fully">((resolve) => {
      intervalId = setInterval(() => {
        try {
          const inForeground = isInForeground();
          if (typeof inForeground !== "boolean") return;
          lastIsInForeground = inForeground;

          if (!hasSeenBackground) {
            if (!inForeground) hasSeenBackground = true;
            return;
          }
          if (inForeground) {
            cancel();
            resolve("fully");
          }
        } catch (e) {
          cancel();
        }
      }, FULLY_POLL_INTERVAL_MS);
    });

    const getStatus = () => ({
      hasSeenBackground,
      lastIsInForeground,
    });

    return { promise, cancel, getStatus };
  }
}

function normalizeRewardError(cause: unknown): RewardError {
  if (
    typeof cause === "object" &&
    cause !== null &&
    "kind" in cause &&
    "summary" in cause &&
    typeof cause.summary === "string"
  ) {
    switch (cause.kind) {
      case "unavailable-controls":
      case "unobservable-controls":
      case "empty-source":
      case "media":
      case "timeout":
      case "cancelled":
      case "conflict":
      case "validation":
      case "unavailable":
        return {
          kind: cause.kind,
          summary: cause.summary,
          cause: "cause" in cause ? cause.cause : undefined,
        };
    }
  }
  return { kind: "media", summary: "Reward failed", cause };
}

export const boosterService = BoosterService.getInstance();

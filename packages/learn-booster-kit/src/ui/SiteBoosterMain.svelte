<script lang="ts">
  import "./app.css";
  import { onDestroy, untrack } from "svelte";
  import { writable, derived } from "svelte/store";
  import Modal from "./components/Modal.svelte";
  import LoadingSpinner from "./components/LoadingSpinner.svelte";
  import EmbedLoginPrompt from "./components/EmbedLoginPrompt.svelte";
  import { EMBED_READY_TIMEOUT_MS, isEmbedReadyMessage } from "../lib/embed/embedding";
  import { configStore } from "../lib/config/config-manager";
  import { language } from "../lib/language";
  import { msToTime } from "../lib/utils/ms-to-time";
  import type {
    Config,
    TimerController,
    MediaOutcome,
    SiteBoosterControls,
  } from "../types";

  interface Props {
    config?: Config;
    timer: TimerController;
    requestId?: string;
    onNewConfig?: (config: Config) => void;
    expectReady?: boolean;
    readyTimeoutMs?: number;
  }
  let { config, timer, requestId = "", expectReady, readyTimeoutMs }: Props = $props();
  const resolvedConfig = $derived(config ?? $configStore);
  const expectsReady = $derived(expectReady ?? resolvedConfig.booster.expectReady ?? false);
  const readyDeadline = $derived(readyTimeoutMs ?? resolvedConfig.booster.readyTimeoutMs ?? EMBED_READY_TIMEOUT_MS);
  const title = $derived(resolvedConfig.rewardType === "board" ? language.boardTitle : language.siteTitle);
  type SiteSource = { requestId: string; url: string; revision: number; expectsReady: boolean };
  let visible = $state(false);
  let activeSource = $state.raw<SiteSource | null>(null);
  let pendingSource: Pick<SiteSource, "requestId" | "url"> | undefined;
  let sourceRevision = 0;
  let iframeLoaded = $state(false);
  let failed = $state(false);
  let loginRequired = $state(false);
  let readyTimeout: ReturnType<typeof setTimeout> | undefined;
  let timerStarted = false;
  let iframeElement = $state<HTMLIFrameElement>();
  const timeLeft = untrack(() => derived(timer.time, msToTime));
  const modalHasHidden = writable(false);
  const listeners = new Set<(outcome: MediaOutcome) => void>();
  let lastOutcome: MediaOutcome | undefined;
  function report(source: SiteSource, status: "playing" | "closed" | "error" | "login-required") {
    if (source !== activeSource) return;
    const outcome: MediaOutcome =
      status === "error"
        ? {
            requestId: source.requestId,
            status,
            error: { kind: "network", summary: "Site iframe failed to load" },
          }
        : { requestId: source.requestId, status };
    lastOutcome = outcome;
    for (const listener of listeners) listener(outcome);
  }
  const hostname = $derived.by(() => {
    try {
      return new URL(activeSource?.url ?? "").hostname;
    } catch {
      return "";
    }
  });
  function activateSource() {
    clearTimeout(readyTimeout);
    iframeLoaded = false;
    failed = false;
    loginRequired = false;
    timerStarted = false;
    lastOutcome = undefined;
    activeSource =
      pendingSource?.requestId === requestId && pendingSource.url
        ? { ...pendingSource, revision: ++sourceRevision, expectsReady: expectsReady }
        : null;
    if (activeSource?.expectsReady) {
      const source = activeSource;
      // מחזור פרוטוקול מוגבל בזמן גם אם iframe לא מפעיל load כלל.
      startTimer();
      readyTimeout = setTimeout(() => {
        if (!visible || activeSource !== source) return;
        loginRequired = true;
        report(source, "login-required");
      }, readyDeadline);
    }
  }
  function startTimer() {
    if (timerStarted) return;
    timerStarted = true;
    timer.start();
  }
  function showModal() {
    if (visible) return;
    modalHasHidden.set(false);
    visible = true;
    // ה-URL והמזהה נלכדים יחד רק בהפעלה, ללא preload של iframe מוסתר.
    activateSource();
  }
  function hideModal() {
    if (!visible) return;
    visible = false;
    clearTimeout(readyTimeout);
    timer.stop();
    if (activeSource) report(activeSource, "closed");
    // פירוק ה-frame מונע רענון URL ישן כש-requestStore מתאפס או מתחלף.
    activeSource = null;
    iframeLoaded = false;
    failed = false;
    loginRequired = false;
    modalHasHidden.set(true);
  }
  function setUrl(url: string) {
    pendingSource = { requestId, url };
    if (visible) activateSource();
  }
  function ownsEvent(event: Event, source: SiteSource) {
    return (
      visible &&
      source === activeSource &&
      source.requestId === requestId &&
      event.currentTarget === iframeElement
    );
  }
  function handleLoad(event: Event, source: SiteSource) {
    if (!ownsEvent(event, source)) return;
    iframeLoaded = true;
    // load מציין רק מחזור iframe; אין כאן הוכחה לתוכן אתר חיצוני.
    if (!source.expectsReady) {
      startTimer();
      report(source, "playing");
    }
  }
  function handleMessage(event: MessageEvent) {
    const source = activeSource;
    if (!visible || !source?.expectsReady || loginRequired ||
      !isEmbedReadyMessage(event, source.url, iframeElement?.contentWindow ?? null)) return;
    clearTimeout(readyTimeout);
    iframeLoaded = true;
    report(source, "playing");
  }
  function handleError(event: Event, source: SiteSource) {
    if (!ownsEvent(event, source)) return;
    failed = true;
    report(source, "error");
  }
  function retryAfterLogin() {
    if (!visible || !activeSource) return;
    clearTimeout(readyTimeout);
    loginRequired = false;
    iframeLoaded = false;
    failed = false;
    const source = activeSource = { ...activeSource, revision: ++sourceRevision };
    // רענון frame אינו מתחיל מחדש את זמן הפרס שכבר רץ.
    if (source.expectsReady) readyTimeout = setTimeout(() => {
      if (!visible || activeSource !== source) return;
      loginRequired = true;
      report(source, "login-required");
    }, readyDeadline);
  }
  export const boosterController: SiteBoosterControls = {
    show: showModal,
    hide: hideModal,
    toggle: () => (visible ? hideModal() : showModal()),
    setUrl,
    get requestId() {
      return requestId;
    },
    modalHasHidden,
    getIframe: () => iframeElement ?? null,
    subscribeOutcome(listener) {
      listeners.add(listener);
      if (lastOutcome?.requestId === requestId) listener(lastOutcome);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  onDestroy(() => {
    clearTimeout(readyTimeout);
    if (visible) timer.stop();
    listeners.clear();
  });
</script>

<svelte:window onmessage={handleMessage} />

<div id="booster-container" class:show={visible} dir="rtl">
  <main class="min-h-screen flex items-center justify-center">
    <Modal {visible}>
      <section
        class="w-[90vw] md:w-[80vw] max-w-5xl bg-white rounded-2xl border-2 border-gray-500 overflow-hidden shadow-xl"
      >
        <header
          class="flex items-center justify-between gap-3 px-5 py-3 bg-gray-600 text-white"
        >
          <h2>{title} • {$timeLeft}{resolvedConfig.rewardType === "board" ? "" : ` ${hostname}`}</h2>
          {#if resolvedConfig.system.enableHideModalButton}
            <button
              type="button"
              onclick={hideModal}
              aria-label={language.closeReward}>{language.closeReward}</button
            >
          {/if}
        </header>
        <div class="relative bg-gray-200">
          {#if loginRequired && activeSource}
            <EmbedLoginPrompt url={activeSource.url} onReturn={retryAfterLogin} />
          {:else if failed}
            <p role="alert">{language.siteError}</p>
          {:else if activeSource}
            {#key activeSource.revision}
              {@const source = activeSource}
              <iframe
                bind:this={iframeElement}
                src={source.url}
                class="w-full h-[80vh] border-0 bg-white"
                allow="autoplay;"
                title={hostname || language.siteTitle}
                onload={(event) => handleLoad(event, source)}
                onerror={(event) => handleError(event, source)}
                name="booster-iframe"
                data-owner="booster-iframe"
              ></iframe>
            {/key}
            {#if !iframeLoaded}<LoadingSpinner
                message={language.siteLoading}
              />{/if}
          {:else}
            <p role="status">{language.siteEmpty}</p>
          {/if}
        </div>
      </section>
    </Modal>
  </main>
</div>

<style>
  #booster-container {
    display: none;
  }
  #booster-container.show {
    display: block;
  }
</style>

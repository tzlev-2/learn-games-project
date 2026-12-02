<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { writable, derived } from "svelte/store";
  import VideoDialog from "./components/VideoDialog.svelte";
  import Modal from "./components/Modal.svelte";
  import { msToTime } from "../lib/utils/ms-to-time";
  import {
    getVideoBlobResult,
    isFullyKiosk,
  } from "../lib/fully-kiosk/fully-kiosk";
  import { configStore } from "../lib/config/config-manager";
  import { loadVideoUrlsResult } from "../lib/video/video-loader";
  import { language } from "../lib/language";
  import type {
    Config,
    VideoController,
    TimerController,
    MediaOutcome,
    VideoItem,
    PlayerControls,
  } from "../types";
  import type { OwnedVideoUrl, MediaError } from "../lib/video/media-result";

  interface Props {
    config?: Config;
    timer: TimerController;
    requestId?: string;
  }
  let { config, timer, requestId = "" }: Props = $props();
  const localConfig = $derived(config ?? $configStore);
  const sourceRevision = $derived(
    JSON.stringify([
      requestId,
      localConfig.video.source,
      localConfig.video.googleDriveFolderUrl,
      localConfig.video.videos,
    ]),
  );
  let visible = $state(false);
  let videoController = $state<VideoController>();
  let videos = $state<VideoItem[]>([]);
  let currentVideoIndex = $state(0);
  let videoUrl = $state("");
  let loading = $state(false);
  let loadError = $state<MediaError | null>(null);
  let revision = 0;
  let owned: OwnedVideoUrl | undefined;
  let nextLoad: AbortController | undefined;
  type MediaOwner = { revision: number; source: string; requestId: string };
  let mediaOwner = $state.raw<MediaOwner | null>(null);
  const modalHasHidden = writable(false);
  const outcomeListeners = new Set<(outcome: MediaOutcome) => void>();
  let lastOutcome: MediaOutcome | undefined;
  const timeFormatted = untrack(() =>
    derived(timer.time, (value) => msToTime(Math.round(value / 1000) * 1000)),
  );

  function report(
    status: "ready" | "playing" | "closed" | "error",
    error?: MediaError,
    ownerId = requestId,
  ) {
    const outcome: MediaOutcome =
      status === "error"
        ? {
            requestId: ownerId,
            status,
            error: error ?? {
              kind: "playback",
              summary: "Video playback failed",
            },
          }
        : { requestId: ownerId, status };
    lastOutcome = outcome;
    for (const listener of outcomeListeners) listener(outcome);
  }
  function releaseOwned() {
    owned?.release();
    owned = undefined;
  }
  function ownsMedia(owner: MediaOwner) {
    return (
      owner === mediaOwner &&
      owner.revision === revision &&
      owner.source === sourceRevision &&
      owner.requestId === requestId
    );
  }
  async function loadItem(
    index: number,
    items: VideoItem[],
    token: number,
    source: Config["video"]["source"],
    signal: AbortSignal,
  ) {
    const ownerSource = sourceRevision;
    const ownerId = requestId;
    const current = () =>
      token === revision && !signal.aborted && ownerSource === sourceRevision;
    const item = items[index];
    if (!item) {
      loadError = { kind: "empty-source", summary: "No video source" };
      loading = false;
      report("error", loadError);
      return;
    }
    if (isFullyKiosk() && source === "local") {
      const result = await getVideoBlobResult(item.url, signal);
      if (!current()) {
        if (result.isOk()) result.value.release();
        return;
      }
      if (result.isErr()) {
        loadError = result.error;
        loading = false;
        report("error", result.error);
        return;
      }
      releaseOwned();
      owned = result.value;
      videoUrl = result.value.url;
    } else {
      if (!current()) return;
      releaseOwned();
      videoUrl = item.url;
    }
    mediaOwner = { revision: token, source: ownerSource, requestId: ownerId };
    loading = false;
    report("ready", undefined, ownerId);
  }
  $effect(() => {
    sourceRevision;
    const ownerSource = sourceRevision;
    const ownerId = requestId;
    const snapshot = untrack(() =>
      structuredClone($state.snapshot(localConfig)),
    );
    const token = ++revision;
    const controller = new AbortController();
    nextLoad?.abort();
    releaseOwned();
    mediaOwner = null;
    videoUrl = "";
    loadError = null;
    loading = true;
    currentVideoIndex = 0;
    lastOutcome = undefined;
    void (async () => {
      let items = snapshot.video.videos;
      if (!items.length) {
        const result = await loadVideoUrlsResult(snapshot);
        if (
          token !== revision ||
          controller.signal.aborted ||
          ownerSource !== sourceRevision
        )
          return;
        if (result.isErr()) {
          loading = false;
          loadError = result.error;
          report("error", result.error, ownerId);
          return;
        }
        items = result.value.videos;
      }
      if (
        token !== revision ||
        controller.signal.aborted ||
        ownerSource !== sourceRevision
      )
        return;
      videos = items;
      await loadItem(0, items, token, snapshot.video.source, controller.signal);
    })();
    return () => {
      controller.abort();
      revision++;
      releaseOwned();
    };
  });
  async function nextVideo() {
    nextLoad?.abort();
    nextLoad = new AbortController();
    const token = ++revision;
    const index = (currentVideoIndex + 1) % Math.max(1, videos.length);
    currentVideoIndex = index;
    loading = true;
    loadError = null;
    videoUrl = "";
    await loadItem(
      index,
      videos,
      token,
      localConfig.video.source,
      nextLoad.signal,
    );
  }
  function showModal() {
    modalHasHidden.set(false);
    visible = true;
    if (loadError) report("error", loadError);
    else videoController?.play();
  }
  function hideModal() {
    if (!visible) return;
    const ownerId = mediaOwner?.requestId ?? requestId;
    visible = false;
    videoController?.pause();
    timer.stop();
    report("closed", undefined, ownerId);
    modalHasHidden.set(true);
  }
  export const modalController: PlayerControls = {
    show: showModal,
    hide: hideModal,
    toggle: () => (visible ? hideModal() : showModal()),
    get video() {
      return videoController;
    },
    get requestId() {
      return requestId;
    },
    modalHasHidden,
    subscribeOutcome(listener) {
      outcomeListeners.add(listener);
      if (lastOutcome?.requestId === requestId) listener(lastOutcome);
      return () => {
        outcomeListeners.delete(listener);
      };
    },
  };
  onDestroy(() => {
    revision++;
    nextLoad?.abort();
    releaseOwned();
    videoController?.pause();
    outcomeListeners.clear();
  });
</script>

<div id="show-container" class:show={visible} dir="rtl">
  <main class="min-h-screen flex items-center justify-center">
    <Modal {visible}>
      {#if loadError || loading || !videoUrl}
        <section class="rounded-2xl bg-white p-6 text-center" role="status">
          <h2>{language.videoTitle}</h2>
          <p>
            {loading
              ? language.videoLoading
              : loadError?.kind === "empty-source"
                ? language.videoEmpty
                : language.videoError}
          </p>
          {#if localConfig.system.enableHideModalButton}
            <button type="button" onclick={hideModal}
              >{language.closeReward}</button
            >
          {/if}
        </section>
      {:else if mediaOwner}
        {#key mediaOwner}
          {@const owner = mediaOwner}
          <VideoDialog
            config={localConfig}
            {visible}
            {videoUrl}
            isCurrent={() => ownsMedia(owner)}
            mimeType={videos[currentVideoIndex]?.mimeType ?? "video/mp4"}
            bind:videoController
            onVideoEnded={() => {
              if (visible && ownsMedia(owner)) void nextVideo();
            }}
            time={$timeFormatted}
            {hideModal}
            {modalHasHidden}
            {timer}
            onMediaError={(error) => {
              if (ownsMedia(owner)) {
                loadError = error;
                report("error", error, owner.requestId);
              }
            }}
            onMediaPlaying={() => {
              if (ownsMedia(owner))
                report("playing", undefined, owner.requestId);
            }}
          />
        {/key}
      {/if}
    </Modal>
  </main>
</div>

<style>
  #show-container {
    display: none;
  }
  #show-container.show {
    display: block;
  }
</style>

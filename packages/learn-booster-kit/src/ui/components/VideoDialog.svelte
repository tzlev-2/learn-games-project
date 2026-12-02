<script lang="ts">
  import { onMount, onDestroy } from "svelte";
  import { language } from "../../lib/language";
  import type { MediaError } from "../../lib/video/media-result";
  import PlayIcon from "../primitives/icons/PlayIcon.svelte";
  import LoadingSpinner from "./LoadingSpinner.svelte";
  import XIcon from "../primitives/icons/XIcon.svelte";

  import type { Writable } from "svelte/store";
  import type { Config, VideoController, TimerController } from "../../types";
  import { log } from "../../lib/logger.svelte";

  interface VideoDialogProps {
    config: Config;
    visible: boolean;
    videoUrl: string;
    mimeType: string;
    videoController?: VideoController;
    time?: string;
    onVideoEnded: () => void;
    hideModal: () => void;
    modalHasHidden: Writable<boolean>;
    timer: TimerController;
    onMediaError?: (error: MediaError) => void;
    onMediaPlaying?: () => void;
    isCurrent?: () => boolean;
  }

  let {
    config,
    videoUrl,
    mimeType,
    visible = $bindable(false),
    videoController = $bindable(),
    time = $bindable("00:00"),
    onVideoEnded = $bindable(),
    hideModal = $bindable(),
    modalHasHidden,
    timer,
    onMediaError,
    onMediaPlaying,
    isCurrent = () => true,
  }: VideoDialogProps = $props();

  let hideProgress = $derived(config.video.hideProgressBar);

  let videoElement = $state<HTMLVideoElement>();
  let loading = $state(true);
  let paused = $state(true);
  let error = $state<string | null>(null);

  function play() {
    const element = videoElement;
    const source = videoUrl;
    if (!element || !visible || !isCurrent()) return;
    element
      .play()
      .then(() => {
        if (
          videoElement === element &&
          videoUrl === source &&
          visible &&
          isCurrent()
        )
          paused = false;
      })
      .catch((cause: unknown) => {
        if (
          videoElement !== element ||
          videoUrl !== source ||
          !visible ||
          !isCurrent()
        )
          return;
        paused = true;
        error = language.videoError;
        onMediaError?.({
          kind:
            cause instanceof Error && cause.name === "NotAllowedError"
              ? "blocked"
              : "playback",
          summary: "Video play failed",
          cause,
        });
      });
  }
  function pause() {
    if (!videoElement) return;
    videoElement.pause();
    paused = true;
  }

  function toggle() {
    if (paused) {
      play();
    } else {
      pause();
    }
  }

  onMount(() => {
    videoController = {
      play,
      pause,
      toggle,
    };
  });

  onDestroy(() => {
    videoElement?.pause();
    videoController = undefined;
  });

  // כשמשתנה כתובת הסרטון
  $effect(() => {
    (async () => {
      if (videoUrl) {
        loading = true;
        error = null;
        if (videoElement) {
          videoElement.load(); // טעינה מחדש של הסרטון
        }
      }
    })();
  });

  $effect(() => {
    if (visible && videoUrl && !loading) play();
  });

  function ownsVideoEvent(event: Event) {
    return isCurrent() && event.currentTarget === videoElement;
  }
  function handleVideoLoaded(event: Event) {
    if (!ownsVideoEvent(event)) return;
    loading = false;
    error = null;
    if (videoElement && visible) {
      play();
    }
  }

  function handleVideoError(event: Event) {
    if (!isCurrent()) return;
    if (
      event.currentTarget !== videoElement &&
      event.currentTarget !== videoElement?.querySelector("source")
    )
      return;
    loading = false;
    error = language.videoError;
    onMediaError?.({
      kind: "playback",
      summary: "Video element failed",
      cause: videoElement?.error ?? event,
    });
  }

  function onClickVideoToggle() {
    if (paused) {
      play();
    } else {
      pause();
    }
  }

  function handleVideoEnded(event: Event) {
    if (!visible || !ownsVideoEvent(event)) return;
    if (onVideoEnded) {
      onVideoEnded();
    }
  }

  function closeButton() {
    log("closeButton");
    hideModal();
  }
</script>

<div id="container" class="p-5 w-full flex justify-center">
  <div
    id="card"
    class="max-h-svh rounded-2xl overflow-hidden bg-white
            border-2 border-gray-500 shadow-lg w-[80%]"
    class:visible
  >
    <!-- כותרת -->
    <div
      id="header"
      class="py-[1vw] px-4
      bg-gradient-to-r from-gray-400 to-gray-500
      border-b-2 border-gray-500
      flex gap-3 items-center justify-between"
    >
      <div class="flex items-center gap-2">
        <div class="animate-pulse">
          <PlayIcon />
        </div>
        <h2 class="text-xl font-bold text-white">{language.videoTitle}</h2>
        <p class="text-xl font-bold text-white">•</p>
        <p class="text-xl font-bold text-white">{time}</p>
      </div>

      {#if config.system.enableHideModalButton}
        <button
          type="button"
          aria-label={language.closeReward}
          id="close-button"
          onclick={closeButton}
          class="border border-red-700 bg-red-400
                     rounded-full aspect-square h-4 cursor-pointer"
        ></button>
      {:else}
        <div
          id="close-button"
          class="border border-gray-600 bg-gray-500
                   rounded-full aspect-square h-4 cursor-pointer"
        ></div>
      {/if}
    </div>

    <!-- תוכן -->
    <div id="content" class="p-[2.5vw]">
      {#if loading && !error}
        <LoadingSpinner message={language.videoLoading} />
      {/if}

      {#if error}
        <div
          class="flex flex-col items-center justify-center gap-3 py-10 text-center"
        >
          <div class="text-5xl"><XIcon size={48} /></div>
          <div class="text-red-600 text-lg font-bold">{error}</div>
        </div>
      {:else}
        {#key videoUrl}
          <video
            controls
            controlslist="nodownload nofullscreen noplaybackrate noremoteplayback novolume"
            preload="auto"
            bind:this={videoElement}
            bind:paused
            class="rounded-lg
          border border-gray-500
          bg-gray-400
          w-full
          "
            class:hide-progress={hideProgress}
            onloadeddata={handleVideoLoaded}
            onerror={handleVideoError}
            onended={handleVideoEnded}
            onwaiting={(event) => {
              if (visible && ownsVideoEvent(event)) timer.pause();
            }}
            onplaying={(event) => {
              if (visible && ownsVideoEvent(event)) {
                timer.start();
                onMediaPlaying?.();
              }
            }}
          >
            <source src={videoUrl} type={mimeType} onerror={handleVideoError} />
            {language.videoUnsupported}
          </video>
        {/key}
      {/if}
    </div>
  </div>
</div>

<style type="text/postcss">
  @reference "tailwindcss";

  #card {
    transition: transform 1.5s;
    transform: scale(0);
  }
  #card.visible {
    transform: scale(1);
  }

  h2 {
    font-family: "Heebo", sans-serif;
    font-optical-sizing: auto;
    font-weight: 300;
  }

  video::-webkit-media-controls-volume-slider,
  video::-webkit-media-controls-volume-control-container,
  video::-webkit-media-controls-mute-button,
  video::-webkit-media-controls-fullscreen-button {
    display: none !important;
  }

  video.hide-progress::-webkit-media-controls-timeline,
  video.hide-progress::-webkit-media-controls-current-time-display,
  video.hide-progress::-webkit-media-controls-time-remaining-display {
    display: none !important;
  }
</style>

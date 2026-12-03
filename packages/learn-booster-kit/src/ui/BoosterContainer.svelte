<script lang="ts">
  import { onMount } from "svelte";
  import { fade } from "svelte/transition";
  import { boosterService } from "../lib/booster-service";
  import type { PlayerControls, SiteBoosterControls, Config } from "../types";
  import VideoMain from "./VideoMain.svelte";
  import SiteBoosterMain from "./SiteBoosterMain.svelte";
  import Settings from "./components/Settings.svelte";
  import { getProfilesRecoveryError } from "../lib/config";
  import { language } from "../lib/language";
  import { log } from "../lib/logger.svelte";

  let videoMainInstance = $state<{ modalController: PlayerControls }>();
  let siteMainInstance = $state<{ boosterController: SiteBoosterControls }>();

  let videoControls: PlayerControls | undefined = $derived(
    videoMainInstance?.modalController,
  );
  let siteControls: SiteBoosterControls | undefined = $derived(
    siteMainInstance?.boosterController,
  );

  // Settings visibility managed here, triggered by service
  let settingsVisible = $state(false);

  // Configuration subscription
  let config = $state<Config>();
  let boosterReady = $state(false);
  let previewError = $state(false);
  let configError = $state(false);
  const rewardRequest = boosterService.rewardRequest;
  const playerConfig = $derived($rewardRequest?.configSnapshot ?? config);

  onMount(() => {
    let destroyed = false;
    let unsubscribeConfig: () => void = () => {};

    // Initialize the service (async, side effect)
    boosterService
      .init()
      .then(() => {
        if (destroyed) return;
        boosterReady = true;
        configError = Boolean(getProfilesRecoveryError());

        // Subscribe to config
        unsubscribeConfig = boosterService.config.subscribe((v) => {
          config = v;
          configError = Boolean(getProfilesRecoveryError());
        });

        boosterService.registerSettingsControls({
          show: () => (settingsVisible = true),
          hide: () => (settingsVisible = false),
        });

        log("BoosterContainer mounted");
      })
      .catch(() => {
        if (!destroyed) previewError = true;
      });

    return () => {
      destroyed = true;
      unsubscribeConfig();
    };
  });

  // Register controls when available
  $effect(() => {
    if (boosterReady && videoControls) {
      return boosterService.registerVideoControls(
        videoControls,
        $rewardRequest?.requestId,
      );
    }
  });
  $effect(() => {
    if (boosterReady && siteControls) {
      return boosterService.registerSiteControls(
        siteControls,
        $rewardRequest?.requestId,
      );
    }
  });

  function handleSettingsClose() {
    settingsVisible = false;
  }

  async function handleShowVideoPreview(newConfig: Config) {
    previewError = false;
    const result = await boosterService.triggerRewardResult(
      undefined,
      newConfig,
    );
    if (result.isErr()) previewError = true;
  }
</script>

<!-- 
    BoosterContainer
    Acts as the View Manager. 
    It renders the heavy components (Video, Site) which manage their own DOM persistence (display: none).
    It renders the Settings Modal when requested.
-->

<div id="learn-booster-root">
  <div class="learn-booster">
    {#if configError}<p
        class="fixed bottom-4 start-4 z-[101] rounded bg-white p-4"
        role="alert"
      >
        {language.configFailed}
      </p>{/if}
    {#if previewError}<p
        class="fixed bottom-4 start-4 z-[101] rounded bg-white p-4"
        role="alert"
      >
        {language.rewardFailed}
      </p>{/if}
    {#if config && boosterService.timer}
      {#if playerConfig?.rewardType === "video"}
        <div id="video-main-wrapper">
          <VideoMain
            config={playerConfig}
            requestId={$rewardRequest?.requestId}
            timer={boosterService.timer}
            bind:this={videoMainInstance}
          />
        </div>
      {/if}

      {#if playerConfig?.rewardType === "site" || playerConfig?.rewardType === "board"}
        <div id="site-main-wrapper">
          <SiteBoosterMain
            config={playerConfig}
            requestId={$rewardRequest?.requestId}
            timer={boosterService.timer}
            expectReady={playerConfig.booster.expectReady}
            readyTimeoutMs={playerConfig.booster.readyTimeoutMs}
            bind:this={siteMainInstance}
            onNewConfig={() => {}}
          />
        </div>
      {/if}

      {#if settingsVisible && config}
        <!-- Z-index 100 to be above everything else -->
        <div
          id="settings-modal-overlay"
          class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          transition:fade={{ duration: 200 }}
        >
          <div
            class="w-full max-w-xl mx-4 relative"
            role="button"
            tabindex="0"
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
          >
            <Settings
              {config}
              controller={{
                show: () => (settingsVisible = true),
                hide: () => (settingsVisible = false),
                toggle: () => (settingsVisible = !settingsVisible),
              }}
              handleShowVideo={handleShowVideoPreview}
            />
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>

<style type="text/postcss">
  #video-main-wrapper,
  #site-main-wrapper {
    display: contents;
  }

  /* Ensure the root doesn't block clicks when children are hidden */
  #learn-booster-root {
    position: absolute;
    top: 0;
    inset-inline-start: 0;
    width: 0;
    height: 0;
    overflow: visible;
    /* pointer-events: none; */
  }

  /* Re-enable pointer events for the modal wrapper */
  :global(#learn-booster-root .fixed) {
    pointer-events: auto;
  }

  /* Children separate components (VideoMain, SiteBoosterMain) handle their own pointer-events/visibility */
</style>

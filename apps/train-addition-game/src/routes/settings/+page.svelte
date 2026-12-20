<script lang="ts">
  import { LearningPanel } from 'learning-kit';
  import { learning } from '$lib/stores/learning';
  import SettingsControls from "./_components/SettingsControls.svelte";
  import { goto } from "$app/navigation";
  import { base } from "$app/paths";
  import { onMount } from "svelte";
  import { GameSettingsPage, boosterService, configStore } from "learn-booster-kit";
  import { settingsHandle } from "$lib/stores/settings.svelte";
  import { initializeBooster } from "$lib/services/booster-init";
  import { language } from "$lib/services/language";

  let ready = $state(false);
  let initializationError = $state(false);
  onMount(() => {
    let mounted = true;
    void initializeBooster().then(() => { if (mounted) ready = true; })
      .catch(() => { if (mounted) initializationError = true; });
    return () => { mounted = false; };
  });
</script>

<svelte:head><title>{language.settingsHeading}</title></svelte:head>

<div class="ta-settings" dir="rtl">
  {#if initializationError}
    <p role="alert">{language.settingsInitError}</p>
  {:else if !ready}
    <p role="status">{language.loadingSettings}</p>
  {:else}
    <GameSettingsPage
      basePath={base}
      title={language.settingsHeading}
      onBack={() => void goto(`${base}/game`)}
      settings={settingsHandle}
      config={$configStore}
      handleShowVideo={(config) => void boosterService.triggerReward(undefined, config)}
    >
      {#snippet gameSection(scope)}
        <LearningPanel tracker={learning} />
        <SettingsControls {scope} />
      {/snippet}
    </GameSettingsPage>
  {/if}
</div>

<style>
  .ta-settings { width: 100%; height: 100%; min-height: 0; background: #f1f5f9; font-family: var(--theme-font-body, sans-serif); }
  .ta-settings > p { padding: 2rem; text-align: center; color: #475569; }
  .ta-settings :global(.settings-panel) { max-width: 42rem; }
  .ta-settings :global(.settings-panel > header) { height: 76px; padding-block: 16px; position: sticky; top: 0; z-index: 10; background: rgb(241 245 249 / 0.9); backdrop-filter: blur(4px); }
  .ta-settings :global(.settings-panel > header h1) { font-weight: 700; }
  .ta-settings :global(.back) { background: #16a34a; color: white; border-radius: 0.75rem; box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1); }
  .ta-settings :global(.back:hover) { background: #15803d; }
  /* כותרת וסימון דריסה נשברים בתוך התא המקומי בלי לשנות את הקיט. */
  .ta-settings :global(.setting-row .heading) { flex-wrap: wrap; }
  .ta-settings :global(.setting-row strong) { min-width: 0; flex: 1 1 auto; }
</style>

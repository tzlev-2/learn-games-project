<script lang="ts">
  import { LearningPanel } from 'learning-kit';
  import { learning } from '$lib/stores/learning';
  import { goto } from "$app/navigation";
  import { base } from "$app/paths";
  import { onMount } from "svelte";
  import { GameSettingsPage, SettingsIcon, boosterService, configStore } from "learn-booster-kit";
  import { settingsHandle } from "$lib/stores/settings.svelte";
  import { initializeBooster } from "$lib/services/booster-init";
  import { language } from "$lib/services/language";
  import GameSettingsFields from "./_components/GameSettingsFields.svelte";

  let ready = $state(false);
  let initializationError = $state(false);
  onMount(() => {
    let mounted = true;
    void initializeBooster().then(() => { if (mounted) ready = true; })
      .catch(() => { if (mounted) initializationError = true; });
    return () => { mounted = false; };
  });
</script>

<svelte:head>
  <title>{language.settingsPageTitle}</title>
</svelte:head>

{#if initializationError}
  <p class="initialization-message" role="alert">{language.initializationError}</p>
{:else if !ready}
  <p class="initialization-message" role="status">{language.settingsLoading}</p>
{:else}
  <div class="sc-settings">
    <GameSettingsPage
      basePath={base}
      title={language.settingsHeading}
      onBack={() => void goto(`${base}/`)}
      settings={settingsHandle}
      config={$configStore}
      handleShowVideo={(config) => void boosterService.triggerReward(undefined, config)}
    >
      {#snippet titleIcon()}<span class="inline-block align-middle" aria-hidden="true"><SettingsIcon size="1em" /></span>{/snippet}
      {#snippet gameSection(scope)}
        <LearningPanel tracker={learning} />
        <GameSettingsFields {scope} />
      {/snippet}
    </GameSettingsPage>
  </div>
{/if}

<style>
  .sc-settings { height: 100%; min-height: 0; overflow: hidden; }
  .sc-settings :global(.back) {
    background: var(--theme-brand-primary);
    color: white;
    box-shadow: var(--theme-shadow-elevated);
    border-radius: 0.75rem;
  }
  /* כותרת וסימון נשברים בתוך תא השורה בלי לשנות את הקיט. */
  .sc-settings :global(.setting-row.bare) { min-height: 0; }
  .sc-settings :global(.setting-row .heading) { flex-wrap: wrap; }
  .sc-settings :global(.setting-row strong) { min-width: 0; flex: 1 1 auto; }
  .initialization-message { padding: 1.5rem; text-align: center; color: var(--theme-text-primary); }
</style>

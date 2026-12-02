<script lang="ts">
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { base } from "$app/paths";
  import {
    GameSettingsPage,
    boosterService,
    configStore,
  } from "learn-booster-kit";
  import { settingsHandle } from "$lib/stores/settings.svelte";
  import { initializeBooster } from "$lib/services/booster-init";
  import { language } from "$lib/services/language";
  import { gameState } from "$lib/stores/game-state.svelte";
  import GameSettingsFields from "./_components/GameSettingsFields.svelte";

  let ready = $state(false);
  let initializationError = $state(false);
  onMount(() => {
    let mounted = true;
    void initializeBooster()
      .then(() => {
        if (mounted) ready = true;
      })
      .catch(() => {
        if (mounted) initializationError = true;
      });
    return () => {
      mounted = false;
    };
  });

  // האיפוס נשאר באירוע הלחיצה כדי לשמר את מחוות המשתמש להקראה.
  function backToGame() {
    gameState.resetGame();
    void goto(`${base}/play`);
  }
</script>

<svelte:head
  ><title>{language.settingsPageTitle} — {language.gameTitle}</title
  ></svelte:head
>

{#if initializationError}
  <p class="initialization-message" role="alert">
    {language.initializationError}
  </p>
{:else if !ready}
  <p class="initialization-message" role="status">{language.loadingLabel}</p>
{:else}
  <div class="settings-page">
    <GameSettingsPage
      basePath={base}
      title={language.settingsPageTitle}
      onBack={backToGame}
      settings={settingsHandle}
      config={$configStore}
      handleShowVideo={(config) =>
        void boosterService.triggerReward(undefined, config)}
    >
      {#snippet gameSection(scope)}<GameSettingsFields {scope} />{/snippet}
    </GameSettingsPage>
  </div>
{/if}

<style>
  .settings-page {
    min-height: 0;
    height: 100%;
    overflow: hidden;
    background: linear-gradient(to bottom right, #fef3c7, #ffffff, #fed7aa);
  }
  .settings-page :global(.game-settings-page) {
    padding: 1.5rem 1rem;
  }
  .settings-page :global(.settings-panel) {
    max-width: 720px;
    gap: 1.25rem;
  }
  .settings-page :global(.settings-panel > header h1) {
    font-size: 1.75rem;
    font-weight: 900;
    color: #1e3a8a;
  }
  .settings-page :global(.back) {
    background: #16a34a;
    color: white;
    font-weight: 700;
    padding: 0.6rem 1.2rem;
    border-radius: 9999px;
    box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);
  }
  .settings-page :global(.back:hover) {
    background: #15803d;
  }
  .initialization-message {
    padding: 1.5rem;
    text-align: center;
    color: var(--theme-text-primary);
  }
  /* הסף של המשחק הוא לוחות × שאלות; אינו משתמש בסף התורות של המחזק. */
  .settings-page :global(div:has(> #turnsPerVideo)) {
    display: none;
  }
</style>

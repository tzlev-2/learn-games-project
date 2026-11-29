<script lang="ts">
  import "./app.css";
  import { goto } from "$app/navigation";
  import { base } from "$app/paths";
  import { page } from "$app/state";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { language } from "$lib/services/language";
  import {
    BoosterContainer,
    AdminGate,
    GameShell,
    HomeIcon,
    SettingsIcon,
  } from "learn-booster-kit";
  import { onMount } from "svelte";
  import { initializeBooster } from "$lib/services/booster-init";

  let { children } = $props();

  let ready = $state(false);
  const isSettings = $derived(
    page.url.pathname.replace(/\/$/, "").endsWith("/settings"),
  );

  onMount(() => {
    let mounted = true;
    void initializeBooster()
      .then(() => {
        if (mounted) ready = true;
      })
      .catch((error) => console.error(language.initializationError, error));
    return () => {
      mounted = false;
    };
  });

  function handleHome() {
    gameState.reset();
    goto(`${base}/`);
  }
</script>

<svelte:head>
  <title>{language.pageTitle}</title>
</svelte:head>

<div class="passcode-app" class:settings-screen={isSettings} dir="rtl">
  <GameShell layout="fill" background="none">
    {#snippet header()}
      <header class="app-header">
        <button
          type="button"
          class="icon-button"
          aria-label={language.homeLabel}
          onclick={handleHome}><HomeIcon size={24} /></button
        >
        <div class="success-counter">
          <span>{language.successCountLabel}</span><bdi dir="ltr"
            >{gameState.correctCount}</bdi
          >
        </div>
        <AdminGate onUnlock={() => goto(`${base}/settings`)}>
          <button
            type="button"
            class="icon-button"
            aria-label={language.settingsLabel}
            ><SettingsIcon size={24} /></button
          >
        </AdminGate>
      </header>
    {/snippet}
    <div class="page-content">{@render children()}</div>
  </GameShell>
</div>

<div class="relative z-[9999] pointer-events-none">
  {#if ready}<BoosterContainer />{/if}
</div>

<style>
  .passcode-app {
    height: 100svh;
    overflow: hidden;
    background: linear-gradient(to bottom, #1e293b, #334155 50%, #0f172a);
    color: #fff;
    font-family: system-ui, "Segoe UI", Tahoma, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .page-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }
  .app-header {
    position: relative;
    display: grid;
    grid-template-columns: 48px 1fr 48px;
    align-items: center;
    gap: 16px;
    height: 72px;
    padding-inline: 20px;
    background: #1e293b;
  }
  .icon-button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: #e2e8f0;
    cursor: pointer;
  }
  .icon-button:hover {
    opacity: 0.8;
  }
  .icon-button:focus-visible {
    outline: 2px solid #60a5fa;
    outline-offset: 2px;
  }
  .success-counter {
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: 8px;
    color: #e2e8f0;
    font-size: 16px;
    line-height: 32px;
  }
  .success-counter bdi {
    color: #fff;
    font-size: 24px;
  }
  .settings-screen .app-header {
    height: 64px;
  }
  .settings-screen .icon-button {
    width: 44px;
    height: 44px;
  }
  .passcode-app :global(button) {
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  @media (prefers-reduced-motion: reduce) {
    .passcode-app :global(*),
    .passcode-app :global(*::before),
    .passcode-app :global(*::after) {
      animation: none !important;
      transition: none !important;
    }
  }
</style>

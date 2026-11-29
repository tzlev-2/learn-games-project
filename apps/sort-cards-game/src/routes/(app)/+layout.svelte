<script lang="ts">
  import "../app.css";
  import { goto } from "$app/navigation";
  import { base } from "$app/paths";
  import { initializeBooster } from "$lib/services/booster-init";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { language } from "$lib/services/language";
  import {
    BoosterContainer,
    AdminGate,
    GameShell,
    HeaderBar,
    IconButton,
    ScoreBadge,
    HomeIcon,
    SettingsIcon,
  } from "learn-booster-kit";
  import { onMount } from "svelte";

  let { children } = $props();

  let ready = $state(false);
  let initializationError = $state(false);
  onMount(() => {
    let mounted = true;
    void initializeBooster().then(() => { if (mounted) ready = true; })
      .catch(() => { if (mounted) initializationError = true; });
    return () => { mounted = false; };
  });

  function handleHome() {
    gameState.reset();
    goto(`${base}/`);
  }
</script>

<!-- ה-gradient של המשחק נשאר מאחורי ה-shell (background="none").
     layout="fill": ה-shell ממלא את h-screen והדפים ממלאים את השטח שמתחת ל-header. -->
<div
  class="h-screen overflow-hidden bg-linear-to-b from-amber-100 via-orange-50 to-yellow-100"
>
  <GameShell layout="fill" background="none">
    {#snippet header()}
      <HeaderBar balanced class="relative z-10">
        {#snippet leftActions()}
          <IconButton label={language.homeLabel} variant="floating" onclick={handleHome}>
            {#snippet icon()}<HomeIcon size={22} />{/snippet}
          </IconButton>
        {/snippet}

        {#snippet centerInfo()}
          <ScoreBadge
            label={language.cardsLabel}
            value="{gameState.sortedCardsInRound}/{gameState.totalCardsInRound}"
            variant="success"
            class="sc-score"
          />
          <ScoreBadge
            label={language.correctLabel}
            value={gameState.correctCount}
            variant="warning"
            class="sc-score"
          />
        {/snippet}

        {#snippet rightActions()}
          <!-- כפתור הגדרות מוגן (AdminGate חוסם תלמידים) -->
          <AdminGate onUnlock={() => goto(`${base}/settings`)}>
            <IconButton label={language.settingsLabel} variant="floating">
              {#snippet icon()}<SettingsIcon size={22} />{/snippet}
            </IconButton>
          </AdminGate>
        {/snippet}
      </HeaderBar>
    {/snippet}

    <div class="flex h-full flex-col">
      {@render children()}
    </div>
  </GameShell>
</div>

{#if initializationError}
  <p class="initialization-message" role="alert">{language.initializationError}</p>
{/if}

<div class="relative z-[9999] pointer-events-none">
  {#if ready}<BoosterContainer />{/if}
</div>

<style>
  .initialization-message { position: fixed; inset-block-end: 1rem; inset-inline: 1rem; color: var(--theme-text-primary); text-align: center; }
  /* ה-header המקורי הציג את הערכים בטקסט גדול (text-lg), בלי מסגרת */
  :global(.sc-score) {
    font-size: 1.125rem;
    border-color: transparent;
  }
</style>

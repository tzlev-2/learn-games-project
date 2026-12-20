<script lang="ts">
  import NumericKeypad from "./_components/NumericKeypad.svelte";
  import PasscodeDots from "./_components/PasscodeDots.svelte";
  import PasscodeHint from "./_components/PasscodeHint.svelte";
  import FeedbackOverlay from "./_components/FeedbackOverlay.svelte";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { settings } from "$lib/stores/settings.svelte";
  import { boosterService, type Config } from "learn-booster-kit";
  import { onDestroy, onMount } from "svelte";
  import { language } from "$lib/services/language";
  import { initializeBooster } from "$lib/services/booster-init";

  let config = $state<Config>();
  let unsubscribeConfig: (() => void) | undefined;
  let isRewardPending = $state(false);

  onMount(() => {
    gameState.startPractice();
    let mounted = true;
    void initializeBooster()
      .then(() => {
        if (!mounted) return;
        unsubscribeConfig = boosterService.config.subscribe((value) => {
          config = value;
        });
      })
      .catch((error) => console.error(language.initializationError, error));
    return () => {
      mounted = false;
    };
  });

  onDestroy(() => {
    unsubscribeConfig?.();
  });

  async function handleGetReward() {
    if (isRewardPending) return;
    isRewardPending = true;
    await boosterService.triggerReward();
    gameState.completeReward();
    isRewardPending = false;
  }

  // הפעלת פרס אוטומטית כשמגיע ל-REWARD
  $effect(() => {
    if (gameState.state === "REWARD") {
      handleGetReward();
    }
  });

  // איפוס isRewardPending כשיוצאים ממצב REWARD
  $effect(() => {
    if (gameState.state !== "REWARD") {
      isRewardPending = false;
    }
  });

  const progressValue = $derived(gameState.winsSinceLastReward);
  const progressMax = $derived(config?.turnsPerReward ?? 3);

  // ספירה לאחור לcooldown
  let now = $state(Date.now());
  $effect(() => {
    const interval = setInterval(() => {
      now = Date.now();
    }, 100);
    return () => clearInterval(interval);
  });

  const cooldownRemaining = $derived(
    gameState.state === "ERROR"
      ? Math.max(0, Math.ceil((gameState.cooldownUntilTs - now) / 1000))
      : 0,
  );
</script>

<svelte:head>
  <title>{language.pageTitle}</title>
</svelte:head>

<div class="game-main">
  {#if settings.boosterEnabled && config && gameState.state !== "SUCCESS" && gameState.state !== "ERROR"}
    <aside class="reinforcer" aria-label={language.progressLabel}>
      <bdi class="reinforcer-count" dir="ltr">{progressValue}/{progressMax}</bdi
      >
      <span class="reinforcer-label">{language.progressLabel}</span>
      <div
        class="reinforcer-track"
        role="progressbar"
        aria-label={language.progressLabel}
        aria-valuemin="0"
        aria-valuemax={progressMax}
        aria-valuenow={progressValue}
      >
        <div
          class="reinforcer-fill"
          style:transform={`scaleX(${Math.min(1, progressValue / Math.max(1, progressMax))})`}
        ></div>
      </div>
    </aside>
  {/if}
  <div class="game-stage">
    <div class="game-stack">
      <PasscodeHint {now} />
      <PasscodeDots />
      <NumericKeypad />
    </div>
  </div>
</div>
<FeedbackOverlay {cooldownRemaining} />

<style>
  .game-main {
    position: relative;
    box-sizing: border-box;
    display: grid;
    place-items: center;
    height: 100%;
    min-height: 600px;
    padding: 24px;
    color: #fff;
  }
  .game-stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 320px minmax(0, 1fr);
    align-items: center;
    gap: 24px;
    width: 100%;
    max-width: 944px;
    height: 552px;
  }
  .game-stack {
    display: grid;
    grid-column: 2;
    grid-row: 1;
    grid-template-rows: 112px 24px 368px;
    gap: 24px;
    width: 320px;
    height: 552px;
  }
  .reinforcer {
    position: absolute;
    inset-block-start: 24px;
    inset-inline-end: 24px;
    display: grid;
    justify-items: center;
    gap: 4px;
    width: 96px;
    padding: 12px;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 12px;
    background: rgb(255 255 255 / 10%);
  }
  .reinforcer-count {
    font-size: 24px;
    line-height: 32px;
    color: #e2e8f0;
  }
  .reinforcer-label {
    font-size: 16px;
    line-height: 24px;
    color: #cbd5e1;
  }
  .reinforcer-track {
    width: 64px;
    height: 8px;
    margin-block-start: 4px;
    overflow: hidden;
    border-radius: 4px;
    background: rgb(255 255 255 / 16%);
  }
  .reinforcer-fill {
    width: 100%;
    height: 100%;
    background: #60a5fa;
    transform-origin: right;
    transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  @media (max-width: 900px) {
    .game-main {
      height: auto;
      min-height: calc(100svh - 72px);
      padding: 144px 16px 32px;
    }
    .game-stage {
      display: flex;
      flex-direction: column;
      gap: 24px;
      width: 320px;
      height: auto;
    }
    .game-stack {
      flex: none;
    }
    .reinforcer {
      inset-block-start: 16px;
      inset-inline-end: 16px;
    }
  }
</style>

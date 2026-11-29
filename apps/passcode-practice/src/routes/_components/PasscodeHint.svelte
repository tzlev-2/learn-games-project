<!--
  כרטיס רמז — מצב showHint: מציג תמיד.
  מצב עיוור (!showHint): כפתור רמז עם 2 טיימרים סדרתיים:
    שלב 1 — רמז גלוי (אמבר)
    שלב 2 — המתנה (לבן)
-->
<script lang="ts">
  import { settings } from "$lib/stores/settings.svelte";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { language } from "$lib/services/language";

  const text = language.hint;

  interface Props {
    now: number;
  }

  let { now }: Props = $props();

  const isHintVisible = $derived(now < gameState.hintVisibleUntilTs);
  const isOnCooldown = $derived(now < gameState.hintCooldownUntilTs);

  // שלב 1: טיימר הצגת הרמז (צהוב/אמבר)
  const visibleRemaining = $derived(
    isHintVisible ? Math.ceil((gameState.hintVisibleUntilTs - now) / 1000) : 0,
  );
  const visibleProgress = $derived(
    isHintVisible
      ? ((gameState.hintVisibleUntilTs - now) / settings.hintVisibleMs) * 100
      : 0,
  );

  // שלב 2: טיימר המתנה — רק לאחר שהרמז נעלם
  const waitRemaining = $derived(
    !isHintVisible && isOnCooldown
      ? Math.ceil((gameState.hintCooldownUntilTs - now) / 1000)
      : 0,
  );
  const waitProgress = $derived(
    !isHintVisible && isOnCooldown
      ? ((gameState.hintCooldownUntilTs - now) / settings.hintCooldownMs) * 100
      : 0,
  );

  const CIRCUMFERENCE = 2 * Math.PI * 24;
</script>

{#snippet timer(value: number, progress: number)}
  <span class="hint-timer" role="img" aria-label={text.remaining(value)}>
    <svg class="timer-ring" viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <circle class="timer-track" cx="28" cy="28" r="24" stroke-width="4" />
      <circle
        class="timer-value"
        cx="28"
        cy="28"
        r="24"
        stroke-width="4"
        stroke-dasharray={CIRCUMFERENCE}
        stroke-dashoffset={CIRCUMFERENCE *
          (1 - Math.max(0, Math.min(100, progress)) / 100)}
      />
    </svg>
    <bdi dir="ltr">{value}</bdi>
  </span>
{/snippet}

<div class="hint-slot">
  {#if settings.isPasscodeValid}
    {#if settings.showHint || isHintVisible}
      <div class="hint-copy">
        <span class="hint-label"
          >{settings.showHint ? text.passcode : text.label}</span
        >
        <bdi class="hint-code" dir="ltr">{settings.passcode}</bdi>
      </div>
      {#if !settings.showHint}{@render timer(
          visibleRemaining,
          visibleProgress,
        )}{/if}
    {:else if isOnCooldown}
      <div class="hint-wait">
        <span class="hint-label">{text.nextHint}</span>{@render timer(
          waitRemaining,
          waitProgress,
        )}
      </div>
    {:else}
      <button
        type="button"
        class="hint-button"
        onclick={() => gameState.useHint()}>{text.show}</button
      >
    {/if}
  {/if}
</div>

<style>
  .hint-slot {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 320px;
    height: 112px;
    padding: 12px 16px;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 16px;
    background: rgb(255 255 255 / 10%);
    color: #fff;
  }
  .hint-copy {
    min-width: 0;
    text-align: center;
  }
  .hint-label {
    display: block;
    color: #e2e8f0;
    font-size: 16px;
    line-height: 24px;
  }
  .hint-code {
    display: block;
    font-size: 48px;
    line-height: 64px;
    font-weight: 500;
    letter-spacing: 0.12em;
    padding-inline-start: 0.12em;
  }
  .hint-timer {
    position: relative;
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    flex: none;
    color: #e2e8f0;
  }
  .timer-ring {
    position: absolute;
    inset: 0;
    width: 56px;
    height: 56px;
    transform: rotate(-90deg);
  }
  .timer-track {
    stroke: rgb(255 255 255 / 20%);
  }
  .timer-value {
    stroke: #cbd5e1;
    stroke-linecap: round;
  }
  .hint-timer bdi {
    position: relative;
    font-size: 24px;
    line-height: 32px;
    font-weight: 500;
  }
  .hint-wait {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .hint-button {
    min-width: 128px;
    min-height: 48px;
    padding: 8px 16px;
    border: 1px solid rgb(255 255 255 / 10%);
    border-radius: 10px;
    background: rgb(0 0 0 / 20%);
    color: #fff;
    font: inherit;
    font-size: 24px;
    line-height: 32px;
    cursor: pointer;
  }
  .hint-button:hover {
    opacity: 0.8;
  }
  .hint-button:focus-visible {
    outline: 2px solid #60a5fa;
    outline-offset: 2px;
  }
</style>

<script lang="ts">
  import { BackspaceIcon } from "learn-booster-kit";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { language } from "$lib/services/language";

  const KEYS = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    null,
    "0",
    "backspace",
  ];
  const isDisabled = $derived(
    gameState.state === "ERROR" ||
      gameState.state === "SUCCESS" ||
      gameState.state === "REWARD",
  );
  const showBackspace = $derived(gameState.entered.length > 0);
</script>

<div class="keypad" role="group" aria-label={language.keypad} dir="ltr">
  {#each KEYS as key, index (key ?? index)}
    {#if key === null || (key === "backspace" && !showBackspace)}
      <span aria-hidden="true"></span>
    {:else if key === "backspace"}
      <button
        type="button"
        class="key backspace-key"
        disabled={isDisabled}
        aria-label={language.deleteDigit}
        onclick={() => gameState.backspace()}
        ><BackspaceIcon size={32} /></button
      >
    {:else}
      <button
        type="button"
        class="key"
        disabled={isDisabled}
        aria-label={key}
        onclick={() => gameState.pressDigit(key)}
        ><bdi dir="ltr">{key}</bdi></button
      >
    {/if}
  {/each}
</div>

<style>
  .keypad {
    display: grid;
    grid-template-columns: repeat(3, 80px);
    grid-template-rows: repeat(4, 80px);
    gap: 16px;
    justify-self: center;
    width: 272px;
    height: 368px;
    direction: ltr;
  }
  .key {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    width: 80px;
    height: 80px;
    padding: 0;
    border: 1px solid rgb(255 255 255 / 14%);
    border-radius: 50%;
    background: rgb(255 255 255 / 20%);
    color: #fff;
    font: inherit;
    font-size: 36px;
    line-height: 48px;
    font-weight: 400;
    cursor: pointer;
  }
  .key:hover:not(:disabled) {
    opacity: 0.88;
  }
  .key:disabled {
    background: rgb(255 255 255 / 10%);
    color: #cbd5e1;
    border-color: rgb(255 255 255 / 10%);
    cursor: default;
  }
  .key:focus-visible {
    outline: 2px solid #60a5fa;
    outline-offset: 2px;
  }
  .key:not(:disabled):active {
    transform: scale(0.98);
  }
</style>

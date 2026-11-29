<script lang="ts">
  import { gameState } from "$lib/stores/game-state.svelte";
  import { settings } from "$lib/stores/settings.svelte";
  import { language } from "$lib/services/language";
  const passcodeLength = $derived(settings.passcode.length);
  const filledCount = $derived(gameState.entered.length);
</script>

<div
  class="entry-dots"
  role="img"
  aria-label={language.enteredDigits(filledCount, passcodeLength)}
  dir="ltr"
>
  {#each Array(passcodeLength) as _, index (index)}
    <span
      class="entry-dot"
      class:correct={gameState.digitStatuses[index] === "correct"}
      class:wrong={gameState.digitStatuses[index] === "wrong"}
      class:entered={index < filledCount}
      aria-hidden="true"
    ></span>
  {/each}
</div>

<style>
  .entry-dots {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    direction: ltr;
  }
  .entry-dot {
    box-sizing: border-box;
    width: 20px;
    height: 20px;
    border: 2px solid #cbd5e1;
    border-radius: 50%;
  }
  .entered {
    background: #fff;
    border-color: #fff;
  }
  .correct {
    background: #86efac;
    border-color: #86efac;
  }
  .wrong {
    background: #fdba74;
    border-color: #fdba74;
  }
</style>

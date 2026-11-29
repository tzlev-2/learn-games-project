<script lang="ts">
  import { CheckIcon, XIcon } from "learn-booster-kit";
  import { gameState } from "$lib/stores/game-state.svelte";
  import { language } from "$lib/services/language";

  let { cooldownRemaining = 0 }: { cooldownRemaining?: number } = $props();
  const text = language.feedback;
  const isSuccess = $derived(gameState.state === "SUCCESS");
  const isError = $derived(gameState.state === "ERROR");
</script>

{#if isSuccess || isError}
  <div
    class="feedback"
    class:success={isSuccess}
    class:error={isError}
    role="status"
  >
    <div class="feedback-icon">
      {#if isSuccess}<CheckIcon size={96} />{:else}<XIcon size={72} />{/if}
    </div>
    <div>
      <p class="feedback-title">{isSuccess ? text.correct : text.wrong}</p>
      <p class="feedback-secondary">{isSuccess ? text.praise : text.retry}</p>
    </div>
    {#if isError}<div class="feedback-countdown">
        <bdi dir="ltr">{cooldownRemaining}</bdi>
        {language.cooldownSecondsLabel}
      </div>{/if}
  </div>
{/if}

<style>
  .feedback {
    position: fixed;
    inset-block-start: 50%;
    inset-inline-start: 50%;
    transform: translate(50%, -50%);
    z-index: 50;
    pointer-events: none;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 209.734375px;
    padding: 32px 48px;
    border-radius: 24px;
    color: #0f172a;
    text-align: center;
  }
  .success {
    background: #86efac;
  }
  .error {
    width: 176.09375px;
    padding: 28px 40px;
    background: #fdba74;
  }
  .feedback-icon {
    flex: none;
    width: 96px;
    height: 96px;
    margin-block-end: 8px;
  }
  .error .feedback-icon {
    width: 72px;
    height: 72px;
  }
  p {
    margin: 0;
  }
  .feedback-title {
    font-size: 36px;
    line-height: 40px;
    font-weight: 700;
    white-space: nowrap;
  }
  .feedback-secondary {
    margin-block-start: 8px;
    font-size: 20px;
    line-height: 28px;
    font-weight: 400;
    white-space: nowrap;
  }
  .error .feedback-title {
    font-size: 30px;
    line-height: 36px;
  }
  .error .feedback-secondary {
    font-size: 18px;
    line-height: 28px;
  }
  .feedback-countdown {
    margin-block-start: 16px;
    font-size: 18px;
    line-height: 24px;
    white-space: nowrap;
  }
</style>

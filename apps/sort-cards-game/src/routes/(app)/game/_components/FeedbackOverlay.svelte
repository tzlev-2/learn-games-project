<!--
  משוב ויזואלי — נכון/שגוי
-->
<script lang="ts">
  import { CheckIcon, StarIcon, SparklesIcon } from "learn-booster-kit";
  import { language } from "$lib/services/language";
  import { gameState } from "$lib/stores/game-state.svelte";
</script>

{#if gameState.state === "FEEDBACK_CORRECT"}
  <div class="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
    <div class="feedback-correct rounded-3xl bg-green-500/90 px-12 py-8 text-center shadow-2xl backdrop-blur-sm">
      <div class="text-6xl mb-3 animate-success-pop"><span class="feedback-icon"><CheckIcon size="1em" /></span></div>
      <p class="text-3xl font-black text-white">{language.correctFeedback}</p>

      <!-- כוכבים מרחפים -->
      <span class="star" style="--delay: 0s; --x: -40px;"><StarIcon size="1em" /></span>
      <span class="star" style="--delay: 0.1s; --x: 40px;"><StarIcon size="1em" /></span>
      <span class="star" style="--delay: 0.2s; --x: -20px;"><StarIcon size="1em" /></span>
      <span class="star" style="--delay: 0.3s; --x: 30px;"><SparklesIcon size="1em" /></span>
    </div>
  </div>
{/if}


<style>
  /* הסמל אינו מרחיב את הפאנל מעבר לרוחב הטקסט המקורי. */
  .feedback-icon { position: relative; display: inline-block; width: 0; height: 1em; vertical-align: top; }
  .feedback-icon :global(svg) { position: absolute; top: 0; left: 50%; transform: translateX(-50%); }
  @keyframes success-pop {
    0% { transform: scale(0); }
    50% { transform: scale(1.3) rotate(10deg); }
    100% { transform: scale(1) rotate(0deg); }
  }

  .animate-success-pop {
    animation: success-pop 0.4s ease-out;
  }

  @keyframes star-float {
    0% { opacity: 1; transform: translateY(0) translateX(var(--x, 0)); }
    100% { opacity: 0; transform: translateY(-80px) translateX(var(--x, 0)); }
  }

  .star {
    position: absolute;
    font-size: 1.5rem;
    color: #facc15;
    animation: star-float 0.8s ease-out var(--delay, 0s) forwards;
  }

  .feedback-correct {
    position: relative;
  }
</style>

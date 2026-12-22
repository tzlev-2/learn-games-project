<script lang="ts">
  import { letters as t } from '$lib/language';
  import type { LetterScore } from '$lib/letter-report';
  let {
    score,
    legacy = 0,
    large = false
  }: { score: LetterScore; legacy?: number; large?: boolean } = $props();
</script>

<div class="stats">
  {#if score.questions}
    <dl class:large>
      <div>
        <dt>{t.first}</dt>
        <dd>
          <bdi dir="ltr">{score.percent}%</bdi>
          <span>{t.ratio(score.firstCorrect, score.questions)}</span>
          {#if score.small}<small>{t.sample}</small>{/if}
        </dd>
      </div>
      <div>
        <dt>{t.errors}</dt>
        <dd>{score.errors}</dd>
      </div>
      <div>
        <dt>{t.corrected}</dt>
        <dd>{score.corrected}</dd>
      </div>
    </dl>
  {:else}
    <p>{t.noBoards}</p>
  {/if}
  {#if legacy || score.ambiguous || score.single}
    <small class="omitted">
      <strong>{t.omitted}</strong>
      {#if score.ambiguous}<span>{t.ambiguous} · {score.ambiguous}</span>{/if}
      {#if score.single}<span>{t.single} · {score.single}</span>{/if}
      {#if legacy}<span>{t.legacy} · {legacy}</span>{/if}
    </small>
  {/if}
</div>

<style>
  .stats {
    display: grid;
    gap: 0.75rem;
  }
  dl {
    display: flex;
    align-items: start;
    gap: 0.75rem 1.5rem;
    flex-wrap: wrap;
  }
  dl > div {
    flex: 1 1 6rem;
  }
  dl > div:first-child {
    flex: 1.6 1 12rem;
  }
  .large {
    padding: 1rem;
    background: #ecf6f1;
    border-radius: 0.8rem;
  }
  dd {
    display: flex;
    gap: 0.55rem;
    flex-wrap: wrap;
    align-items: baseline;
    font-size: 1.2rem;
  }
  dd span {
    font-size: 1rem;
    font-weight: 500;
  }
  .large dd {
    font-size: 1.6rem;
  }
  small {
    line-height: 1.5;
  }
  .omitted {
    display: flex;
    align-items: center;
    gap: 0.45rem 1rem;
    flex-wrap: wrap;
  }
  dd small {
    color: #75421d;
  }
</style>

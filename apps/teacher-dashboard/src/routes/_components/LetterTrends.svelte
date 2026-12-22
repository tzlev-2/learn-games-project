<script lang="ts">
  import { lang, letters as t, dateText } from '$lib/language';
  import { card, type LetterSession } from '$lib/letter-contracts';
  import { comparableSeries, change, smallSample } from '$lib/letter-report';
  let { sessions }: { sessions: LetterSession[] } = $props();
  const series = $derived(comparableSeries(sessions));
  let index = $state(0);
  const line = $derived(series[index]);
</script>

<section class="panel stack">
  <h3>{t.trend}</h3>
  {#if line}
    {@const group = line.condition}
    {@const selected = card(group.target)}
    {@const delta = change(line.points)}
    <p>{t.trendHint}</p>
    {#if series.length > 1}
      <label>
        {t.choose}
        <select bind:value={index}>
          {#each series as { condition }, i}
            {@const pair = card(condition.target)}
            <option value={i}>
              {pair?.display} · {pair?.letter.name} · {pair?.vowel.displayName} · {t.contrasts[
                condition.contrast
              ]} · {condition.grid} · {t.size(condition.size)} · {t.voice(condition.voice)}
            </option>
          {/each}
        </select>
      </label>
    {/if}
    <div class="actions">
      <bdi class="glyph">{selected?.display}</bdi>
      <strong>{selected?.letter.name} · {selected?.vowel.displayName}</strong>
      <span>{t.contrasts[group.contrast]}</span>
      <small
        ><bdi dir="ltr">{group.grid}</bdi> · {t.size(group.size)} · {t.voice(group.voice)}</small
      >
    </div>
    <ol aria-label={t.first}>
      {#each line.points as point}
        <li class="entry">
          <div class="row">
            <strong>{lang.session} {point.session}</strong>
            <small>{dateText(point.updatedAt)}</small>
            <span>
              <bdi dir="ltr">{point.score.percent}%</bdi> · {t.ratio(
                point.score.firstCorrect,
                point.score.questions
              )}
              {#if point.score.small}<small> · {t.sample}</small>{/if}
            </span>
          </div>
          <div class="track" aria-hidden="true">
            <div style:width={point.score.percent + '%'}></div>
          </div>
        </li>
      {/each}
    </ol>
    <p aria-live="polite">
      {#if delta === null}{t.insufficient(smallSample)}{:else}<strong>{t.difference(delta)}</strong
        >{/if}
    </p>
  {:else}
    <p>{t.noTrend}</p>
  {/if}
</section>

<style>
  .glyph {
    font-size: 1.8rem;
    line-height: 1.6;
  }
  .track {
    background: var(--wash);
    margin-block-start: 0.7rem;
  }
  .track div {
    background: var(--green);
    height: 0.55rem;
  }
  select {
    text-overflow: ellipsis;
  }
  .row span {
    margin-inline-start: auto;
  }
</style>

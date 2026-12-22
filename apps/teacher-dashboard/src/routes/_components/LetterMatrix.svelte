<script lang="ts">
  import type { LetterVowelPair } from 'learn-booster-kit/content/hebrew-letters';
  import { letters as t } from '$lib/language';
  import type { Group, LetterSession } from '$lib/letter-contracts';
  import {
    matrix,
    letterScore,
    smallSample,
    type Focus,
    type LetterScore
  } from '$lib/letter-report';
  import LetterCell from './LetterCell.svelte';

  let { groups, sessions }: { groups: Group[]; sessions: LetterSession[] } = $props();
  let focus = $state<Focus>('all');
  const map = $derived(matrix(groups, focus));
  const filtered = $derived(letterScore(groups, focus));
  let matrixWidth = $state(0);
  let tableWidth = $state(0);
  let selected = $state.raw<{ pair: LetterVowelPair; score: LetterScore }>();
</script>

<section class="panel stack">
  <h3>{t.map}</h3>
  <div class="filters" role="group" aria-label={t.focus}>
    {#each ['all', 'vowel', 'letter', 'unique'] as const as key}
      <button
        aria-pressed={focus === key}
        class:primary={focus === key}
        onclick={() => (focus = key)}>{t.filters[key]}</button
      >
    {/each}
  </div>
  <div>
    <div aria-live="polite">
      <p>{t.hints[focus]}</p>
      {#if focus !== 'all'}
        {#if filtered.questions}
          <strong
            >{t.focused} · {t.ratio(filtered.firstCorrect, filtered.questions)} ·
            <bdi dir="ltr">{filtered.percent}%</bdi></strong
          >
          {#if filtered.small}<small> · {t.sample}</small>{/if}
        {:else}
          <strong>{t.noBoards}</strong>
        {/if}
      {/if}
    </div>
    <small>{t.mapHint}</small>
  </div>
  {#if tableWidth > matrixWidth}<small>{t.scrollMap}</small>{/if}
  <div class="matrix" bind:clientWidth={matrixWidth}>
    <table aria-label={t.map} bind:offsetWidth={tableWidth}>
      <thead>
        <tr>
          <th scope="col">{t.consonant}</th>
          {#each map.vowels as vowel}
            <th scope="col">{vowel.code === 'none' ? t.plain : vowel.displayName}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each map.rows as row}
          <tr>
            <th scope="row">
              <bdi class="glyph">{row.letter.displayChar}</bdi>
              <span class="sr-only">{row.letter.name}</span>
            </th>
            {#each row.cells as cell}
              {@const s = cell.score}
              <td>
                {#if s && (s.questions || s.ambiguous || s.single)}
                  <button
                    class="cell"
                    style:--fill={s.small ? '0%' : (s.percent ?? 0) + '%'}
                    aria-haspopup="dialog"
                    aria-label={[
                      cell.pair.letter.name,
                      cell.pair.vowel.displayName,
                      s.questions ? t.ratio(s.firstCorrect, s.questions) : t.excluded,
                      s.small ? t.sample : ''
                    ].join(' ')}
                    onclick={() => (selected = { pair: cell.pair, score: s })}
                  >
                    <bdi class="glyph">{cell.pair.display}</bdi>
                    {#if s.questions}
                      <bdi dir="ltr">{s.firstCorrect}/{s.questions}{s.small ? '*' : ''}</bdi>
                    {:else}<small>{t.excluded}</small>{/if}
                  </button>
                {:else}
                  <span aria-hidden="true">—</span><span class="sr-only">{t.none}</span>
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <small>{t.legend(smallSample)}</small>
</section>
{#if selected}
  <LetterCell
    {sessions}
    {focus}
    pair={selected.pair}
    score={selected.score}
    close={() => (selected = undefined)}
  />
{/if}

<style>
  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.6rem), 1fr));
    gap: 0.5rem;
  }
  .filters button {
    padding: 0.6rem 0.3rem;
  }
  .filters [aria-pressed='true'] {
    box-shadow: inset 0 -3px var(--green);
  }
  .matrix {
    overflow: auto;
    max-height: 34rem;
    scroll-padding-block-start: 4rem;
    scroll-padding-inline-start: 4rem;
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0.35rem;
    text-align: center;
  }
  th {
    white-space: nowrap;
    padding: 0.25rem;
    position: sticky;
    background: white;
    z-index: 1;
    font-weight: 500;
    color: var(--text);
    font-size: 0.92rem;
  }
  thead th {
    inset-block-start: 0;
  }
  tr th:first-child {
    inset-inline-start: 0;
  }
  thead th:first-child {
    z-index: 2;
  }
  td {
    background: var(--paper);
    border-radius: 0.65rem;
    min-width: 4.7rem;
  }
  .cell {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 0;
    width: 100%;
    padding: 0.4rem;
    min-height: 4.85rem;
    color: var(--dark);
    background: color-mix(in srgb, #b3e4cc var(--fill), white);
    font-size: 0.95rem;
  }
  .glyph {
    font-size: 1.55rem;
    line-height: 1.55;
  }
  .cell bdi {
    white-space: nowrap;
  }
  .cell:focus-visible {
    outline-offset: -3px;
  }
  .cell:hover {
    border-color: var(--green);
  }
</style>

<script lang="ts">
  import type { LearningEvent } from 'learning-core';
  import { replay, report, decide } from 'learning-engine';
  import { reading } from 'learning-engine/reading';
  import { assessmentText as t } from '$lib/services/language';
  let { events }: { events: readonly LearningEvent[] } = $props();
  const state = $derived(replay(events, reading));
  const rows = $derived(state ? report(state, reading) : []);
  const decision = $derived(state && decide(state, reading));
  const focus = $derived(rows.find((r) => r.correct < 2 || r.attempts < 3));
</script>

{#if state}
  <h3>{decision?.kind === 'finish' ? t.status[decision.reason] : t.active}</h3>
  <div>
    <table>
      <thead
        ><tr
          >{#each t.headings as h}<th>{h}</th>{/each}</tr
        ></thead
      >
      <tbody
        >{#each rows as row}
          <tr
            ><th>{t.stages[row.skill]}</th>
            <td dir="ltr">{row.attempts ? row.correct + '/' + row.attempts : '—'}</td>
            <td>{row.assisted}</td><td>{row.skipped}</td>
            <td dir="ltr">{row.reducedTotal ? row.reduced + '/' + row.reducedTotal : '—'}</td></tr
          >
        {/each}</tbody
      >
    </table>
  </div>
  <small>{t.note}</small>
  <p>{focus ? t.suggest + ' · ' + t.stages[focus.skill] : t.more}</p>
{:else}<p>{t.incomplete}</p>{/if}

<style>
  div {
    overflow: auto;
  }
  table {
    width: 100%;
    text-align: center;
  }
  th,
  td {
    padding: 0.5rem;
    border-bottom: 1px solid #dce5ef;
  }
  h3,
  p {
    font-weight: bold;
    margin-block: 1rem;
  }
</style>

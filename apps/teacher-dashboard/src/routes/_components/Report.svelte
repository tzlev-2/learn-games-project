<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { isDefault } from 'learning-platform/defaults';
  import { RefreshCw, ChartNoAxesColumn, ChevronDown, ChevronUp, Clock3 } from '$lib/icons';
  import { lang as t, letters, messages, dateText } from '$lib/language';
  import { createClient, learnerPath } from '$lib/api';
  import type { Workspace, Learner, Metrics } from '$lib/contracts';
  import { access, report, totals, type ReportRow } from '$lib/reports';
  import type { LetterSession } from '$lib/letter-contracts';
  import LetterReport from './LetterReport.svelte';
  import SessionDetails from './SessionDetails.svelte';
  let {
    workspace,
    student,
    expire
  }: { workspace: Workspace; student: Learner; expire: () => void } = $props();
  const api = createClient(() => expire());
  let sessions = $state.raw<ReportRow[]>([]);
  const rows = $derived(sessions.filter((row) => 'scores' in row));
  const recognition = $derived(sessions.filter((row): row is LetterSession => !('scores' in row)));
  let game = $state<'game' | 'words'>('game');
  const showLetters = $derived(recognition.length && (!rows.length || game === 'game'));
  let total = $derived(totals(rows));
  let busy = $state(true);
  let error = $state('');
  let selected = $state('');
  const rights = $derived(access(student));
  const root = $derived(learnerPath(workspace.id, student.id));
  async function reload() {
    busy = true;
    error = selected = '';
    sessions = [];
    const result = await report(api, root, student);
    if (result.ok) sessions = result.value;
    else error = messages[result.reason];
    busy = false;
  }
  onMount(() => {
    void reload();
  });
  onDestroy(api.close);
</script>

{#snippet counts(scores: Metrics, large = false)}
  <dl class="metrics" class:large>
    {#each ['started', 'completed', 'errors', 'hints'] as const as key}
      <div>
        <dt>{t.measures[key]}</dt>
        <dd>{scores[key]}</dd>
      </div>
    {/each}
    {#if scores.correctedWords !== undefined}<div>
        <dt>{t.correctedWords}</dt>
        <dd>{scores.correctedWords}</dd>
      </div>{/if}
  </dl>
{/snippet}
<div class="stack">
  <div class="row">
    <h2>{t.sessions}</h2>
    <button disabled={busy} onclick={reload}><RefreshCw />{t.refresh}</button>
  </div>
  {#if !rights.events}<small>{t.summaryOnly}</small>{/if}
  {#if recognition.length && rows.length}
    <div class="actions" role="group" aria-label={letters.games}>
      {#each ['game', 'words'] as const as id}
        <button
          aria-pressed={game === id}
          onclick={() => {
            game = id;
            selected = '';
          }}>{letters[id]}</button
        >
      {/each}
    </div>
  {/if}
  {#if busy}
    <p role="status">{t.loading}</p>
  {:else if error}
    <p role="alert">{error}</p>
  {:else if showLetters}
    <LetterReport sessions={recognition} {student} {root} {expire} />
  {:else if rows.length}
    <div class="panel stack">
      <div class="row">
        <h3>{t.counter}</h3>
        <small class="flex items-center gap-2"
          ><Clock3 />{t.lastUpdate} {dateText(rows[0].info.updatedAt)}</small
        >
      </div>
      {@render counts(total, true)}
      <small>{t.sync}</small>
    </div>
    {#each rows as row, index (row.id)}
      <article class="panel stack">
        <div class="row">
          <h3>{t.session} {rows.length - index}</h3>
          <small>{t.lastUpdate} {dateText(row.info.updatedAt)}</small>
        </div>
        {#if row.info.content}
          {@const { id, revision } = row.info.content}
          <strong
            ><bdi>{row.title ?? id}</bdi> ·
            {isDefault(id) ? t.readyCollection : t.assignedVersion + ' ' + revision}</strong
          >
        {:else}
          <small>{t.unlinked}</small>
        {/if}
        {@render counts(row.scores)}
        {#if rights.events}
          <button
            aria-expanded={selected === row.id}
            onclick={() => (selected = selected === row.id ? '' : row.id)}
          >
            {#if selected === row.id}<ChevronUp />{t.hide}{:else}<ChevronDown />{t.details}{/if}
          </button>
          {#if selected === row.id}
            <SessionDetails session={row} {student} {root} {expire} />
          {/if}
        {/if}
      </article>
    {/each}
  {:else}
    <div class="empty stack panel">
      <div class="symbol"><ChartNoAxesColumn /></div>
      <h3>{t.noSessions}</h3>
      <p>{t.sync}</p>
    </div>
  {/if}
</div>

<style>
  button[aria-pressed='true'] {
    box-shadow: inset 0 -3px var(--green);
  }
</style>

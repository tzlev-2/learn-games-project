<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { RefreshCw, ChartNoAxesColumn, ChevronDown, ChevronUp, Clock3 } from '$lib/icons';
  import { lang as t, messages, dateText } from '$lib/language';
  import { createClient, learnerPath } from '$lib/api';
  import type { Workspace, Learner, Metrics } from '$lib/contracts';
  import { access, report, totals, type Session } from '$lib/reports';
  import SessionDetails from './SessionDetails.svelte';
  let {
    workspace,
    student,
    expire
  }: { workspace: Workspace; student: Learner; expire: () => void } = $props();
  const api = createClient(() => expire());
  let rows = $state<Session[]>([]);
  let total = $derived(totals(rows));
  let busy = $state(true);
  let error = $state('');
  let selected = $state('');
  const rights = $derived(access(student));
  const root = $derived(learnerPath(workspace.id, student.id));
  async function reload() {
    busy = true;
    error = selected = '';
    rows = [];
    const result = await report(api, root, student);
    if (result.ok) rows = result.value;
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
  {#if busy}
    <p role="status">{t.loading}</p>
  {:else if error}
    <p role="alert">{error}</p>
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
          <strong
            ><bdi>{row.title ?? row.info.content.id}</bdi> · {t.assignedVersion}
            {row.info.content.revision}</strong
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

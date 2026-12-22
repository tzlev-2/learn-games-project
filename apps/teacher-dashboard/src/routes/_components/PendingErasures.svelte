<script lang="ts">
  import { onDestroy } from 'svelte';
  import { History } from '$lib/icons';
  import { lang as t, messages, privacyText as p } from '$lib/language';
  import { createClient, workspacePath } from '$lib/api';
  import type { Workspace } from '$lib/contracts';
  import { eraseLearner, pendingErasures } from '$lib/privacy';
  import ConfirmRemoval from './ConfirmRemoval.svelte';

  let {
    workspace,
    expire,
    completed
  }: {
    workspace: Workspace;
    expire: () => void;
    completed: (learnerId: string) => void;
  } = $props();
  const api = createClient(() => expire());
  let dialog: HTMLDialogElement;
  let rows = $state<string[]>([]);
  let selected = $state('');
  let busy = $state(false);
  let error = $state('');
  let success = $state('');

  async function load() {
    if (!workspace.owner || busy) return;
    if (!dialog.open) dialog.showModal();
    busy = true;
    error = success = selected = '';
    rows = [];
    const result = await api.request(
      workspacePath(workspace.id) + '/pending-erasures',
      pendingErasures
    );
    if (result.ok) rows = result.value;
    else error = messages[result.reason];
    busy = false;
  }
  async function resume() {
    const learnerId = selected;
    selected = '';
    if (!workspace.owner || busy || !rows.includes(learnerId) || !dialog.open) return;
    busy = true;
    success = error = '';
    const result = await eraseLearner(api, { workspaceId: workspace.id, learnerId });
    if (result.ok) {
      rows = rows.filter((id) => id !== learnerId);
      success = p.erased;
      completed(learnerId);
    } else error = messages[result.reason];
    busy = false;
  }
  onDestroy(api.close);
</script>

<button class="plain" onclick={load} disabled={busy}><History />{p.pending}</button>
<dialog bind:this={dialog} aria-labelledby="pending-title" onclose={() => (selected = '')}>
  <div class="stack">
    <div class="row">
      <h2 id="pending-title">{p.pending}</h2>
      <button onclick={() => dialog.close()}>{t.close}</button>
    </div>
    <strong><bdi>{workspace.name}</bdi></strong>
    <p>{p.pendingHelp}</p>
    <p role="status">{busy ? t.loading : success}</p>
    {#if error}<p role="alert">{error}</p>{/if}
    {#each rows as id (id)}
      <div class="row entry">
        <bdi dir="ltr">{id}</bdi>
        <button class="danger" disabled={busy} onclick={() => (selected = id)}
          >{p.resume} <span class="sr-only">{id}</span></button
        >
      </div>
    {:else}
      {#if !busy && !error}<p>{p.none}</p>{/if}
    {/each}
    <button disabled={busy} onclick={load}>{t.refresh}</button>
  </div>
</dialog>
{#if selected}
  <ConfirmRemoval
    {workspace}
    learnerId={selected}
    cancel={() => (selected = '')}
    approve={resume}
  />
{/if}

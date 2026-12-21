<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Plus, LibraryBig, RefreshCw, ArrowRight } from '$lib/icons';
  import type { Edition, Pin } from 'learning-platform';
  import { lang as t, messages } from '$lib/language';
  import { createClient, workspacePath, learnerPath, newId } from '$lib/api';
  import type { Learner, Workspace } from '$lib/contracts';
  import { asDraft, emptyDraft, type Draft } from '$lib/words';
  import { catalog, type Row } from '$lib/catalog';
  import Editor from './Editor.svelte';
  import CollectionCard from './CollectionCard.svelte';
  import CollectionActions from './CollectionActions.svelte';
  import Revisions from './Revisions.svelte';
  import Preview from './Preview.svelte';

  let {
    workspace,
    student,
    expire,
    canLeave,
    dirty = $bindable()
  }: {
    workspace: Workspace;
    student: Learner;
    expire: () => void;
    canLeave: () => boolean;
    dirty: boolean;
  } = $props();
  const api = createClient(() => expire());
  const library = $derived(workspacePath(workspace.id));
  const root = $derived(learnerPath(workspace.id, student.id));
  let rows = $state<Row[]>([]);
  let editing = $state<{ id: string; expected: number; draft: Draft }>();
  let prior = $state<Row>();
  let snapshot = $state<Edition>();
  let preview = $state<Draft>();
  let busy = $state(true);
  let error = $state('');
  let success = $state('');

  async function reload() {
    busy = true;
    error = '';
    rows = [];
    prior = snapshot = undefined;
    const result = await catalog(api, library, root);
    if (result.ok) rows = result.value;
    else error = messages[result.reason];
    busy = false;
  }
  async function assign(row: Row, source: Edition) {
    if (!confirm(t.confirmAssign(source.title, student.nickname, source.revision))) return;
    busy = true;
    error = success = '';
    const result = await api.assign(
      root,
      { id: row.id, revision: source.revision },
      row.personal?.revision ?? 0
    );
    if (result.ok) {
      success = t.assignedOk + ' ' + t.assignedVersion + ' ' + result.value.revision;
      await reload();
    } else error = messages[result.reason];
    busy = false;
  }
  async function history(row: Row, n: number) {
    busy = true;
    snapshot = undefined;
    prior = row;
    success = error = '';
    const result = await api.read(library, { id: row.id, revision: n });
    if (result.ok) snapshot = result.value;
    else error = messages[result.reason];
    busy = false;
  }
  function edit(row?: Row, source?: Edition) {
    error = success = '';
    const draft = source ? asDraft(source) : emptyDraft();
    if (!draft) {
      error = t.unsupported;
      return;
    }
    editing = { id: row?.id ?? newId(), expected: row?.data.revision ?? 0, draft };
    dirty = !!source && source.revision !== row?.data.revision;
    prior = snapshot = undefined;
  }
  async function published(pin: Pin) {
    dirty = false;
    editing = undefined;
    success = t.published;
    await reload();
    rows.sort((a, b) => Number(b.id === pin.id) - Number(a.id === pin.id));
  }
  onMount(() => {
    void reload();
  });
  onDestroy(api.close);
</script>

{#if editing}
  <Editor
    {workspace}
    {expire}
    {editing}
    {published}
    bind:dirty
    back={() => {
      if (canLeave()) {
        dirty = false;
        editing = undefined;
        void reload();
      }
    }}
  />
{:else}
  <div class="stack">
    <div class="row">
      <h2>{prior ? t.prior : t.library}</h2>
      <div class="actions">
        {#if prior}
          <button
            disabled={busy}
            onclick={() => {
              prior = snapshot = undefined;
              error = '';
            }}><ArrowRight />{t.back}</button
          >
        {/if}
        <button
          class="plain"
          disabled={busy}
          onclick={() => {
            success = '';
            void reload();
          }}><RefreshCw />{t.refresh}</button
        >
        {#if !prior && rows.length}<button class="primary" disabled={busy} onclick={() => edit()}
            ><Plus />{t.addCollection}</button
          >{/if}
      </div>
    </div>
    {#if success}<p role="status" class="notice">{success}</p>{/if}
    {#if error}<p role="alert">{error}</p>{/if}
    {#if busy}<p role="status">{t.loading}</p>{/if}
    {#if prior}
      {@const row = prior}
      <Revisions
        {row}
        {snapshot}
        {busy}
        {history}
        {edit}
        {assign}
        show={(draft) => (preview = draft)}
      />
    {:else}
      {#each rows as row (row.id)}
        <CollectionCard {row} {busy} {history}>
          <CollectionActions
            {busy}
            {row}
            source={row.data}
            {edit}
            {assign}
            show={(draft) => (preview = draft)}
          />
        </CollectionCard>
      {:else}
        {#if !busy && !error}
          <div class="panel empty stack">
            <div class="symbol"><LibraryBig /></div>
            <h3>{t.noCollections}</h3>
            <p>{t.start}</p>
            <button class="primary" onclick={() => edit()}><Plus />{t.addCollection}</button>
          </div>
        {/if}
      {/each}
    {/if}
  </div>
{/if}
{#if preview}<Preview
    {workspace}
    {expire}
    draft={preview}
    close={() => (preview = undefined)}
  />{/if}

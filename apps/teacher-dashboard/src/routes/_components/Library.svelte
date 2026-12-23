<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Plus, RefreshCw, ArrowRight } from '$lib/icons';
  import type { Edition, Pin } from 'learning-platform';
  import { lang as t, messages } from '$lib/language';
  import { createClient, workspacePath, learnerPath, newId } from '$lib/api';
  import { hiddenIds, type Learner, type Workspace } from '$lib/contracts';
  import { asDraft, emptyDraft, type Draft } from '$lib/words';
  import { catalog, visibilityPath, type Row } from '$lib/catalog';
  import Editor from './Editor.svelte';
  import CollectionCard from './CollectionCard.svelte';
  import CollectionActions from './CollectionActions.svelte';
  import ReadyCollections from './ReadyCollections.svelte';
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
  let hidden = $state<string[]>();
  let changing = $state(false);
  let problem = $state<{ group: string; text: string }>();
  let editing = $state<{ id: string; expected: number; draft: Draft }>();
  let prior = $state<Row>();
  let snapshot = $state<Edition>();
  let preview = $state<{ draft: Draft; ready?: boolean }>();
  let busy = $state(true);
  let error = $state('');
  let success = $state('');

  async function reload() {
    busy = true;
    error = '';
    rows = [];
    hidden = prior = snapshot = problem = undefined;
    const result = await catalog(api, library, root);
    if (result.ok) ({ rows, hidden } = result.value);
    else error = messages[result.reason];
    busy = false;
  }
  /** ההודעה על כשל מוצגת ליד המדף או האוסף שבו לחצו. הרשימה המלאה חוזרת מהשרת. */
  async function conceal(group: string, ids: string[], value: boolean) {
    changing = true;
    problem = undefined;
    const result = await api.request(visibilityPath(root), hiddenIds, {
      method: 'PUT',
      body: { ids, hidden: value }
    });
    if (result.ok) hidden = result.value;
    else problem = { group, text: messages[result.reason] };
    changing = false;
  }
  async function assign(row: Row, source: Edition) {
    if (!confirm(t.confirmAssign(source.title, student.nickname, source.revision))) return;
    busy = true;
    error = success = '';
    problem = undefined;
    const result = await api.assign(
      root,
      { id: row.id, revision: source.revision },
      row.personal?.revision ?? 0
    );
    if (result.ok) {
      // הקצאה היא בקשה להציג את האוסף, גם אם הוסתר בעבר.
      if (hidden?.includes(row.id)) await conceal(row.id, [row.id], false);
      const failed = problem;
      success = t.assignedOk + ' ' + t.assignedVersion + ' ' + result.value.revision;
      await reload();
      problem = failed;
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
        {#if !prior}<button class="primary" disabled={busy} onclick={() => edit()}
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
        show={(draft) => (preview = { draft })}
      />
    {:else if hidden}
      <h3>{t.mine}</h3>
      {#each rows as row (row.id)}
        <CollectionCard
          {row}
          busy={busy || changing}
          {history}
          hidden={hidden.includes(row.id)}
          conceal={(value) => conceal(row.id, [row.id], value)}
        >
          {#if problem?.group === row.id}<p role="alert">{problem.text}</p>{/if}
          <CollectionActions
            {busy}
            {row}
            source={row.data}
            {edit}
            {assign}
            show={(draft) => (preview = { draft })}
          />
        </CollectionCard>
      {:else}
        <p>{t.noCollections}</p>
      {/each}
      <ReadyCollections
        name={student.nickname}
        {hidden}
        {problem}
        busy={busy || changing}
        {conceal}
        show={(draft) => (preview = { draft, ready: true })}
      />
    {/if}
  </div>
{/if}
{#if preview}<Preview {workspace} {expire} {...preview} close={() => (preview = undefined)} />{/if}

<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { Scope } from 'learning-platform';
  import {
    UserPlus,
    TabletSmartphone,
    ChartNoAxesColumn,
    BookOpen,
    Share2,
    ShieldCheck
  } from '$lib/icons';
  import { lang as t, messages, privacyText as p } from '$lib/language';
  import { eraseLearner } from '$lib/privacy';
  import { createClient, workspacePath } from '$lib/api';
  import { learner, type Learner, type Workspace } from '$lib/contracts';
  import { access } from '$lib/reports';
  import Roster from './Roster.svelte';
  import Library from './Library.svelte';
  import Report from './Report.svelte';
  import Access from './Access.svelte';
  import LearnerPrivacy from './LearnerPrivacy.svelte';
  import PendingErasures from './PendingErasures.svelte';

  let {
    workspace,
    expire,
    dirty = $bindable(),
    canLeave
  }: {
    workspace: Workspace;
    expire: () => void;
    dirty: boolean;
    canLeave: () => boolean;
  } = $props();
  const client = createClient(() => expire());
  let rows = $state<Learner[]>([]);
  let student = $state<Learner>();
  let section = $state<'practice' | 'report' | 'devices' | 'team' | 'data'>('report');
  let erasure = $state<'busy' | 'done' | { unconfirmed: string }>();
  let adding = $state(false);
  let busy = $state(true);
  let error = $state('');
  let nickname = $state('');
  let group = $state('');
  const path = $derived(workspacePath(workspace.id) + '/learners');

  function select(next: Learner) {
    if (!canLeave()) return;
    erasure = undefined;
    student = next;
    section = workspace.owner && access(next).edit ? 'practice' : 'report';
    dirty = false;
    adding = false;
    error = '';
    nickname = group = '';
  }
  async function reload() {
    if (!canLeave()) return;
    erasure = undefined;
    const id = student?.id;
    dirty = false;
    student = undefined;
    rows = [];
    busy = true;
    error = '';
    const result = await client.request(path, learner.array());
    if (result.ok) {
      rows = result.value;
      if (rows.length) select(rows.find((s) => s.id === id) ?? rows[0]);
    } else error = messages[result.reason];
    busy = false;
  }
  async function erase(target: Scope) {
    if (busy || !workspace.owner || section !== 'data') return;
    if (workspace.id !== target.workspaceId || student?.id !== target.learnerId) return;
    // גם אם התשובה אבדה, ייתכן שהגישה כבר נחסמה. טוענים מחדש בלי להשאיר כרטיס ישן.
    busy = true;
    erasure = 'busy';
    student = undefined;
    rows = [];
    const result = await eraseLearner(client, target);
    if (client.signal.aborted) return;
    await reload();
    erasure = result.ok ? 'done' : { unconfirmed: target.learnerId };
  }
  function completed(id: string) {
    if (typeof erasure === 'object' && erasure.unconfirmed === id) erasure = undefined;
  }
  async function add(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    const result = await client.request(path, learner, {
      method: 'POST',
      body: { nickname: nickname.trim(), group: group.trim() || null }
    });
    if (result.ok) {
      rows.push(result.value);
      select(result.value);
    } else error = messages[result.reason];
    busy = false;
  }
  onMount(() => {
    void reload();
  });
  onDestroy(client.close);
</script>

{#snippet pending()}
  {#if workspace.owner}<PendingErasures {workspace} {expire} {completed} />{/if}
{/snippet}
{#if typeof erasure === 'object'}
  <div role="alert" class="mb-4">
    <strong>{p.identifier} <bdi dir="ltr">{erasure.unconfirmed}</bdi></strong>
    <div>{p.uncertain}</div>
  </div>
{:else if erasure === 'done'}
  <p role="status" class="notice mb-4">{p.erased}</p>
{/if}
{#if rows.length === 0 || adding}
  <section class="panel stack narrow">
    {#if busy && !adding}
      <p role="status">{erasure === 'busy' ? p.erasing : t.loading}</p>
    {:else if error && !adding}
      <p role="alert">{error}</p>
      <button onclick={reload}>{t.retry}</button>
    {:else if workspace.owner}
      <div class="symbol"><UserPlus /></div>
      <h1>{rows.length ? t.newStudent : t.empty}</h1>
      {#if !rows.length}<p>{t.emptyHelp}</p>{/if}
      <form class="stack" onsubmit={add} autocomplete="off">
        <label
          >{t.nickname}<input
            required
            maxlength="60"
            bind:value={nickname}
            aria-describedby="nicknameHelp"
          /></label
        >
        <small id="nicknameHelp">{t.privacy}</small>
        <label>{t.group}<input maxlength="60" bind:value={group} /></label>
        {#if error}<p role="alert">{error}</p>{/if}
        <div class="actions">
          <button class="primary" disabled={busy || !nickname.trim()}
            >{busy ? t.saving : t.newStudent}</button
          >
          {#if adding}<button
              type="button"
              disabled={busy}
              onclick={() => {
                adding = false;
                error = '';
                nickname = group = '';
              }}>{t.cancel}</button
            >{/if}
        </div>
      </form>
    {:else}
      <p>{t.sharedEmpty}</p>
      <button onclick={reload}>{t.refresh}</button>
    {/if}
    {#if !busy && !adding}{@render pending()}{/if}
  </section>
{:else if student}
  {@const rights = access(student)}
  <div class="classroom">
    <Roster
      {rows}
      {student}
      {select}
      {reload}
      owner={workspace.owner}
      {pending}
      add={() => {
        if (canLeave()) {
          dirty = false;
          adding = true;
        }
      }}
    />
    <section class="sheet">
      <h1><bdi>{student.nickname}</bdi></h1>
      {#if student.group}<p><bdi>{student.group}</bdi></p>{/if}
      <nav aria-label={t.sections}>
        {#each [{ key: 'practice', icon: BookOpen, visible: workspace.owner && rights.edit }, { key: 'report', icon: ChartNoAxesColumn, visible: rights.summary }, { key: 'devices', icon: TabletSmartphone, visible: workspace.owner }, { key: 'team', icon: Share2, visible: workspace.owner }, { key: 'data', icon: ShieldCheck, visible: workspace.owner }] as const as tab}
          {#if tab.visible}
            <button
              aria-current={section === tab.key ? 'page' : undefined}
              onclick={() => {
                if (section !== tab.key && canLeave()) {
                  dirty = false;
                  section = tab.key;
                }
              }}
            >
              <tab.icon />{t[tab.key]}
            </button>
          {/if}
        {/each}
      </nav>
      {#key student.id + ':' + section}
        {#if section === 'practice' && workspace.owner && rights.edit}
          <Library {workspace} {student} {expire} {canLeave} bind:dirty />
        {:else if section === 'report' && rights.summary}
          <Report {workspace} {student} {expire} />
        {:else if workspace.owner && (section === 'devices' || section === 'team')}
          <Access {workspace} {student} {expire} {section} />
        {:else if workspace.owner && section === 'data'}
          <LearnerPrivacy {workspace} {student} {expire} {erase} />
        {:else}
          <p role="alert">{messages.denied}</p>
        {/if}
      {/key}
    </section>
  </div>
{/if}

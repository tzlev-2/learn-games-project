<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { learnerExportV1 } from 'learning-platform/privacy';
  import type { Scope } from 'learning-platform';
  import { Download, RefreshCw, ShieldCheck, Trash2 } from '$lib/icons';
  import { lang as t, messages, privacyText as p } from '$lib/language';
  import { createClient } from '$lib/api';
  import { deleted, type Learner, type Workspace } from '$lib/contracts';
  import {
    cleanupResult,
    downloadExport,
    privacyPath,
    scopeOf,
    summaryFor,
    type PrivacySummary
  } from '$lib/privacy';
  import RetentionForm from './RetentionForm.svelte';
  import ConfirmRemoval from './ConfirmRemoval.svelte';

  let {
    workspace,
    student,
    expire,
    erase
  }: {
    workspace: Workspace;
    student: Learner;
    expire: () => void;
    erase: (target: Scope) => void;
  } = $props();
  const api = createClient(() => expire());
  let summary = $state.raw<PrivacySummary>();
  let busy = $state(false);
  let error = $state('');
  let success = $state('');
  let confirming = $state<'cleanup' | 'erase'>();
  // הבקשה והאישור קשורים לסיכום שנבדק, גם אם הבחירה הוחלפה בזמן התגובה.
  function current(s: PrivacySummary) {
    return (
      !api.signal.aborted &&
      workspace.owner &&
      s === summary &&
      summaryFor(workspace.id, student).allows(s)
    );
  }
  async function refresh(notice = '', failure = '') {
    if (!workspace.owner || api.signal.aborted) return;
    summary = confirming = undefined;
    success = notice;
    error = failure;
    busy = true;
    const path = privacyPath({ workspaceId: workspace.id, learnerId: student.id });
    const result = await api.request(path, summaryFor(workspace.id, student));
    if (result.ok) summary = result.value;
    else error = messages[result.reason];
    busy = false;
  }
  function start() {
    busy = true;
    success = error = '';
  }
  async function download(s: PrivacySummary) {
    if (busy || !current(s)) return;
    start();
    const result = await api.request(privacyPath(s) + '/export', learnerExportV1);
    if (!current(s)) return;
    if (!result.ok) error = messages[result.reason];
    else if (result.value.nickname !== s.nickname) error = messages.invalidResponse;
    else {
      const file = downloadExport(result.value);
      if (file.ok) success = p.downloading;
      else error = p[file.reason];
    }
    busy = false;
  }
  async function save(s: PrivacySummary, policy: number | null) {
    if (busy || !current(s) || policy === s.retentionDays) return;
    start();
    const result = await api.request(privacyPath(s) + '/retention', deleted, {
      method: 'PUT',
      body: { ...scopeOf(s), retentionDays: policy }
    });
    if (current(s))
      await refresh(result.ok ? p.saved : '', result.ok ? '' : messages[result.reason]);
  }
  async function remove(s: PrivacySummary) {
    const action = confirming;
    confirming = undefined;
    if (busy || !current(s)) return;
    if (action === 'erase') return erase(scopeOf(s));
    const { retentionDays, before, eligible } = s;
    if (action !== 'cleanup' || retentionDays === null || before === null || !eligible) return;
    start();
    const result = await api.request(privacyPath(s) + '/cleanup', cleanupResult, {
      method: 'POST',
      body: { ...scopeOf(s), confirm: 'cleanup', retentionDays, before }
    });
    if (current(s))
      await refresh(
        result.ok ? p.cleaned(result.value.removed) : '',
        result.ok ? '' : messages[result.reason]
      );
  }
  onMount(() => {
    void refresh();
  });
  onDestroy(api.close);
</script>

<div class="stack">
  <div class="row">
    <h2><ShieldCheck />{p.stored}</h2>
    <button disabled={busy} onclick={() => refresh()}><RefreshCw />{t.refresh}</button>
  </div>
  {#if error}<p role="alert">{error}</p>{/if}
  <p role="status" class:notice={!!success}>{busy ? t.loading : success}</p>
  {#if summary}
    {@const s = summary}
    <section class="panel stack">
      <div>
        <strong><bdi>{workspace.name}</bdi> · <bdi>{s.nickname}</bdi></strong>
        <p>{p.identifier} <bdi dir="ltr">{s.learnerId}</bdi></p>
      </div>
      <dl class="metrics large">
        {#each ['sessions', 'events', 'assignments', 'versions', 'devices', 'invitations'] as const as key}
          <div>
            <dt>{p.counts[key]}</dt>
            <dd>{s[key]}</dd>
          </div>
        {/each}
      </dl>
      <small>{p.records}</small>
      <p>{p.exportHelp}</p>
      <button class="primary" disabled={busy} onclick={() => download(s)}
        ><Download />{p.export}</button
      >
    </section>
    <RetentionForm
      summary={s}
      {busy}
      save={(policy) => save(s, policy)}
      cleanup={() => (confirming = 'cleanup')}
    />
    <section class="panel stack">
      <h3>{p.erase}</h3>
      <p>{p.eraseEffect}</p>
      <small>{p.copies}</small>
      <button class="danger" disabled={busy} onclick={() => (confirming = 'erase')}
        ><Trash2 />{p.erase}</button
      >
    </section>
    {#if confirming}
      <ConfirmRemoval
        {workspace}
        learnerId={s.learnerId}
        nickname={s.nickname}
        cleanup={confirming === 'cleanup' ? s : undefined}
        cancel={() => (confirming = undefined)}
        approve={() => remove(s)}
      />
    {/if}
  {/if}
</div>

<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { TabletSmartphone, MailPlus, RefreshCw } from '$lib/icons';
  import { lang as t, dateText, messages } from '$lib/language';
  import { createClient, learnerPath } from '$lib/api';
  import {
    device,
    deviceLink,
    invitation,
    issued,
    deleted,
    type Learner,
    type Workspace,
    type Device,
    type Invitation
  } from '$lib/contracts';
  import DeviceLink from './DeviceLink.svelte';

  let {
    workspace,
    student,
    expire,
    section
  }: { workspace: Workspace; student: Learner; expire: () => void; section: 'devices' | 'team' } =
    $props();
  const api = createClient(() => expire());
  // בסביבת הניסוי הישנה אין פורטל, ולכן גם אין דף לפתיחת הקישור.
  const pilot = import.meta.env.VITE_LEARNING_PILOT === '1';
  const pairing = $derived(section === 'devices');
  const path = $derived(
    learnerPath(workspace.id, student.id) + (pairing ? '/devices' : '/invitations')
  );
  let rows = $state<(Device | Invitation)[]>([]);
  let busy = $state(true);
  let error = $state('');
  let success = $state('');
  let code = $state('');
  let email = $state('');
  let role = $state<Invitation['role']>('summary');
  let until = $state('');
  let token = $state('');
  let link = $state<typeof deviceLink.infer>();
  let now = $state(Date.now());

  async function refresh() {
    busy = true;
    error = '';
    rows = [];
    const result = pairing
      ? await api.request(path, device.array())
      : await api.request(path, invitation.array());
    if (result.ok) {
      rows = result.value;
      const linked = rows.find((row) => row.id === link?.id);
      if (linked && !('claimExpiresAt' in linked)) {
        link = undefined;
        success = t.linkUsed;
      }
    } else error = messages[result.reason];
    busy = false;
  }
  async function makeLink() {
    success = error = '';
    link = undefined;
    busy = true;
    const result = await api.request(path + '/link', deviceLink, { method: 'POST', body: {} });
    if (result.ok) {
      link = result.value;
      await refresh();
    } else error = messages[result.reason];
    busy = false;
  }
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    success = error = '';
    busy = true;
    if (pairing) {
      const result = await api.request(path, device, {
        method: 'POST',
        body: { code: code.trim() }
      });
      if (!result.ok) error = messages[result.reason];
      else {
        if (e.target instanceof HTMLFormElement) e.target.reset();
        code = '';
        success = t.paired;
      }
    } else {
      const expiresAt = new Date(until).getTime();
      if (!(expiresAt > Date.now())) error = t.pastDate;
      else {
        const result = await api.request(path, issued, {
          method: 'POST',
          body: { email: email.trim(), role, expiresAt }
        });
        if (!result.ok) error = messages[result.reason];
        else {
          token = result.value.token;
          email = until = '';
          role = 'summary';
        }
      }
    }
    if (!error) await refresh();
    busy = false;
  }
  async function revoke(id: string) {
    if (!confirm(pairing ? t.revokeDevice : t.confirmRevoke)) return;
    success = error = token = '';
    busy = true;
    const result = await api.request(path + '/' + encodeURIComponent(id), deleted, {
      method: 'DELETE'
    });
    if (result.ok) {
      rows = rows.filter((row) => row.id !== id);
      if (link?.id === id) link = undefined;
      success = pairing ? t.unpaired : t.revoked;
    } else error = messages[result.reason];
    busy = false;
  }
  onMount(() => {
    void refresh();
    const timer = setInterval(() => {
      now = Date.now();
      if (!busy && !document.hidden && rows.some((row) => 'claimExpiresAt' in row)) void refresh();
    }, 10000);
    return () => clearInterval(timer);
  });
  onDestroy(api.close);
</script>

<div class="panel stack">
  {#snippet codeForm()}
    <form class="stack" onsubmit={submit} autocomplete="off">
      <p>{t.pairHint}</p>
      <div class="formline">
        <label>{t.code}<input required dir="ltr" spellcheck="false" bind:value={code} /></label>
        <button class="primary" disabled={busy || !code.trim()}>{t.pair}</button>
      </div>
    </form>
  {/snippet}
  {#if pairing}
    <h2><TabletSmartphone />{t.deviceTitle}</h2>
    {#if pilot}
      {@render codeForm()}
    {:else}
      <p>{t.linkHint}</p>
      {#if link && link.expiresAt > now}
        <DeviceLink token={link.claimToken} expiresAt={link.expiresAt} />
      {/if}
      <button class={link ? '' : 'primary'} disabled={busy} onclick={makeLink}
        >{link ? t.newLink : t.makeLink}</button
      >
      <details>
        <summary>{t.withCode}</summary>
        {@render codeForm()}
      </details>
    {/if}
  {:else if !token}<form class="stack" onsubmit={submit} autocomplete="off">
      <h2><MailPlus />{t.invite}</h2>
      <div class="formline">
        <label>{t.email}<input required type="email" dir="ltr" bind:value={email} /></label>
        <label
          >{t.role}<select aria-label={t.role} bind:value={role}
            >{#each Object.entries(t.roles) as [key, title]}<option value={key}>{title}</option
              >{/each}</select
          ></label
        >
        <label>{t.valid}<input required type="datetime-local" bind:value={until} /></label>
      </div>
      <button class="primary" disabled={busy}>{t.invite}</button>
    </form>
  {:else}
    <div class="notice stack" role="status">
      <label
        >{t.token}<input
          readonly
          dir="ltr"
          value={token}
          onclick={(e) => e.currentTarget.select()}
        /></label
      >
      <p>{t.send}</p>
      <button onclick={() => (token = '')}>{t.close}</button>
    </div>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
  <p role="status">{busy ? t.loading : success}</p>
  <div class="row">
    <h3>{pairing ? t.deviceList : t.members}</h3>
    <button class="plain" disabled={busy} onclick={refresh}><RefreshCw />{t.refresh}</button>
  </div>
  {#each rows as row (row.id)}
    <div class="row entry">
      <div>
        {#if 'email' in row}
          <strong><bdi>{row.email}</bdi></strong>
          <p>{t.roles[row.role]} · {row.accepted ? t.accepted : t.waiting}</p>
        {:else}
          <strong>{t.device} <bdi>{row.id}</bdi></strong>
        {/if}
        {#if 'claimExpiresAt' in row && row.claimExpiresAt !== undefined}
          <small
            >{row.claimExpiresAt <= now ? t.expired : t.pendingPair}
            {dateText(row.claimExpiresAt)}</small
          >
        {:else if row.expiresAt === null}
          <small>{t.untilRevoked}</small>
        {:else}
          <small>{row.expiresAt <= now ? t.expired : t.until} {dateText(row.expiresAt)}</small>
        {/if}
      </div>
      <button class="danger" disabled={busy} onclick={() => revoke(row.id)}
        >{pairing ? t.unpair : t.revoke}</button
      >
    </div>
  {:else}
    {#if !busy && !error}<p>{pairing ? t.noDevices : t.noMembers}</p>{/if}
  {/each}
</div>

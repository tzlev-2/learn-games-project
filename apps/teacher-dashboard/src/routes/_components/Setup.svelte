<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Building2, Ticket } from '$lib/icons';
  import { lang as t, messages } from '$lib/language';
  import { workspace, accepted } from '$lib/contracts';
  import { createClient } from '$lib/api';
  let {
    mode = $bindable(),
    hasWorkspace,
    done,
    expire
  }: {
    mode: 'create' | 'join' | undefined;
    hasWorkspace: boolean;
    done: (id: string) => Promise<void>;
    expire: () => void;
  } = $props();
  let name = $state('');
  let kind = $state('personal');
  let token = $state('');
  let error = $state('');
  let busy = $state(false);
  const api = createClient(() => expire());
  onDestroy(api.close);
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    const result =
      mode === 'create'
        ? await api.request('/v1/workspaces', workspace, {
            method: 'POST',
            body: { name: name.trim(), kind }
          })
        : await api.request('/v1/invitations/accept', accepted, {
            method: 'POST',
            body: { token: token.trim() }
          });
    if (result.ok) await done(result.value.id);
    else error = messages[result.reason];
    busy = false;
  }
</script>

<section class="panel narrow stack">
  <h1>{hasWorkspace ? (mode === 'create' ? t.newWorkspace : t.join) : t.first}</h1>
  {#if !hasWorkspace}
    <p>{t.firstHelp}</p>
    <div class="actions">
      <button
        disabled={busy}
        aria-pressed={mode === 'create'}
        onclick={() => {
          mode = 'create';
          error = '';
        }}><Building2 />{t.newWorkspace}</button
      >
      <button
        disabled={busy}
        aria-pressed={mode === 'join'}
        onclick={() => {
          mode = 'join';
          error = '';
        }}><Ticket />{t.join}</button
      >
    </div>
  {/if}
  <form class="stack" onsubmit={submit} autocomplete="off">
    {#if mode === 'create'}
      <label>{t.workspaceName}<input required maxlength="80" bind:value={name} /></label>
      <label
        >{t.kind}<select aria-label={t.kind} bind:value={kind}
          ><option value="personal">{t.personal}</option><option value="organization"
            >{t.organization}</option
          ></select
        ></label
      >
    {:else}
      <label>{t.inviteCode}<input required dir="ltr" spellcheck="false" bind:value={token} /></label
      >
    {/if}
    {#if error}<p role="alert">{error}</p>{/if}
    <div class="actions">
      <button class="primary" disabled={busy || !(mode === 'create' ? name : token).trim()}
        >{busy ? t.saving : mode === 'create' ? t.create : t.joinAction}</button
      >
      {#if hasWorkspace}<button type="button" disabled={busy} onclick={() => (mode = undefined)}
          >{t.cancel}</button
        >{/if}
    </div>
  </form>
</section>

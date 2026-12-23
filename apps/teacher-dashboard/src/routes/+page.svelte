<script lang="ts">
  import { onMount } from 'svelte';
  import { LogOut, Plus, Ticket, ChevronDown, Building2 } from '$lib/icons';
  import { lang as t, messages } from '$lib/language';
  import { me, signedIn, signedOut, type Account } from '$lib/contracts';
  import { createClient } from '$lib/api';
  import Illustration from './_components/Illustration.svelte';
  import Setup from './_components/Setup.svelte';
  import Classroom from './_components/Classroom.svelte';
  import PrivacyNotice from './_components/PrivacyNotice.svelte';
  import './layout.css';

  const pilot = import.meta.env.VITE_LEARNING_PILOT === '1';
  let user = $state<Account>();
  let selected = $state('');
  let workspace = $derived(user?.workspaces.find((item) => item.id === selected));
  let setup = $state<'create' | 'join'>();
  let error = $state('');
  let busy = $state(true);
  let dirty = $state(false);
  let generation = $state(0);
  const api = createClient(expire);
  function expire() {
    user = undefined;
    dirty = false;
    setup = undefined;
    error = messages.expired;
    busy = false;
  }
  function canLeave() {
    return !dirty || confirm(t.discard);
  }
  function switchTo(id: string, mode?: 'create' | 'join') {
    if (!canLeave()) return;
    selected = id;
    setup = mode;
    error = '';
    dirty = false;
  }
  async function identify(preferred?: string) {
    busy = true;
    error = '';
    const result = await api.request('/v1/me', me);
    if (result.ok) {
      user = result.value;
      const next = user.workspaces.find((w) => w.id === preferred) ?? user.workspaces[0];
      selected = next?.id ?? '';
      setup = next ? undefined : 'create';
      generation++;
    } else {
      user = undefined;
      if (result.reason !== 'expired') error = messages[result.reason];
      else if (new URLSearchParams(location.search).has('error')) error = t.loginError;
    }
    busy = false;
  }
  async function login() {
    busy = true;
    error = '';
    const result = await api.request('/api/auth/sign-in/social', signedIn, {
      method: 'POST',
      body: { provider: 'google', callbackURL: location.origin + '/' }
    });
    if (result.ok && URL.canParse(result.value.url, location.origin)) {
      const url = new URL(result.value.url, location.origin);
      if (
        url.origin === location.origin ||
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      ) {
        location.assign(url.href);
        return;
      }
    }
    error = t.loginError;
    busy = false;
  }
  async function logout() {
    if (!canLeave()) return;
    busy = true;
    const result = await api.request('/api/auth/sign-out', signedOut, { method: 'POST', body: {} });
    if (result.ok) {
      dirty = false;
      user = undefined;
      error = '';
      setup = undefined;
      notice?.postMessage('logout');
      if (result.value.logoutPath) location.replace(result.value.logoutPath);
    } else error = t.logoutError;
    busy = false;
  }
  let notice: BroadcastChannel | undefined;
  onMount(() => {
    void identify();
    if ('BroadcastChannel' in window) {
      notice = new BroadcastChannel('teacher-session');
      notice.onmessage = (e) => {
        if (e.data === 'logout') expire();
      };
    }
    return () => {
      api.close();
      notice?.close();
    };
  });
</script>

<svelte:head><title>{t.title}</title></svelte:head>
<svelte:window
  onbeforeunload={(e) => {
    if (dirty) e.preventDefault();
  }}
  onpageshow={(e) => {
    if (e.persisted) location.reload();
  }}
/>
{#snippet games()}
  <nav aria-label={t.games}>
    <a href="/find-letter" target="_blank" rel="noopener noreferrer">{t.openLetters}</a>
    <a href="/wordys" target="_blank" rel="noopener noreferrer">{t.openWordys}</a>
  </nav>
{/snippet}
{#snippet brand()}
  <div class="brand"><img src="/mark.svg" width="40" height="40" alt="" />{t.brand}</div>
{/snippet}
{#if !user}
  <main class="welcome">
    <div class="cover">
      <Illustration />
      <section class="stack">
        {@render brand()}
        <h1>{t.app}</h1>
        <p>{t.intro}</p>
        {#if error}<p role="alert">{error}</p>{/if}
        <button class="primary" disabled={busy} onclick={login}>{busy ? t.loading : t.login}</button
        >
        {#if error}<button onclick={() => identify()}>{t.retry}</button>{/if}
        <small>{t.private}</small>
        {@render games()}
        <PrivacyNotice />
        {#if pilot}<small>{t.pilot}</small>{/if}
      </section>
    </div>
  </main>
{:else}
  <a class="skip" href="#main">{t.skip}</a>
  <header>
    <div class="topbar wrap">
      {@render brand()}
      {#if pilot}<small>{t.pilot}</small>{/if}
      {@render games()}
      <div class="account">
        <PrivacyNotice />
        <bdi>{user.email}</bdi><button disabled={busy} class="plain" onclick={logout}
          ><LogOut />{t.logout}</button
        >
      </div>
    </div>
  </header>
  <main class="wrap" id="main">
    {#if error}<p role="alert">{error}</p>{/if}
    {#if workspace}
      <div class="toolbar">
        <div class="flex items-center gap-2 min-w-0">
          <Building2 />
          <div class="picker">
            <select
              aria-label={t.workspace}
              value={selected}
              onchange={(e) => {
                switchTo(e.currentTarget.value);
                e.currentTarget.value = selected;
              }}
            >
              {#each user.workspaces as option}
                <option value={option.id}>{option.name} · {t[option.kind]}</option>
              {/each}
            </select>
            <ChevronDown />
          </div>
          <small>{workspace.owner ? t.owner : t.shared}</small>
        </div>
        <div class="actions">
          <button class="plain" onclick={() => switchTo(selected, 'create')}
            ><Plus />{t.newWorkspace}</button
          >
          <button class="plain" onclick={() => switchTo(selected, 'join')}
            ><Ticket />{t.join}</button
          >
        </div>
      </div>
    {/if}
    {#if setup}
      <Setup bind:mode={setup} hasWorkspace={!!workspace} done={identify} {expire} />
    {:else if workspace}
      {#key generation + ':' + workspace.id}
        <Classroom {workspace} {expire} bind:dirty {canLeave} />
      {/key}
    {/if}
  </main>
{/if}

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 1.25rem;
  }
  nav a {
    color: var(--green);
    text-decoration: underline;
    text-underline-offset: 0.25em;
    font-weight: 500;
    padding-block: 0.75rem;
  }
</style>

<script lang="ts">
  import {
    fetchEmbedCheck,
    openEmbedLogin,
    type EmbedCheckResult,
    type EmbedLoginSession,
  } from "../../lib/embed/embedding";
  import { language } from "../language";
  import RefreshIcon from "../primitives/icons/RefreshIcon.svelte";

  let {
    url,
    endpoint,
    revision = 0,
  }: {
    url: string;
    endpoint?: string;
    revision?: number;
  } = $props();
  const text = language.embed;
  let result = $state<EmbedCheckResult | null>(null);
  let loading = $state(false);
  let attempt = $state(0);
  let loginOpened = $state(false);
  let loginNavigationUnavailable = $state(false);
  let loginManaged = $state(false);
  let session: EmbedLoginSession | null = null;

  $effect(() => {
    const value = url.trim();
    const target = endpoint;
    void revision;
    void attempt;
    result = null;
    loading = Boolean(target && value);
    if (!target || !value) return;
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      const checked = await fetchEmbedCheck(value, target, controller.signal);
      if (controller.signal.aborted) return;
      result = checked;
      loading = false;
    }, 350);
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  });

  // שמירה אוטומטית של אותה כתובת אינה מבטלת חיווי כניסה או מאפשרת טאב נוסף.
  // רק יעד חדש או בקשת בדיקה חוזרת מפורשת מתחילים ניסיון התחברות חדש.
  $effect(() => {
    void url;
    void endpoint;
    void attempt;
    loginOpened = false;
    loginNavigationUnavailable = false;
    return () => { session?.cancel(); session = null; };
  });

  function login() {
    if (loginOpened || result?.status !== "login-required") return;
    session = openEmbedLogin(url, (reason) => {
      session = null;
      loginOpened = false;
      loginNavigationUnavailable = reason === "unavailable";
      attempt++;
    });
    loginOpened = session !== null;
    loginManaged = session?.managed ?? false;
    loginNavigationUnavailable = !loginOpened;
  }
</script>

{#if endpoint && url.trim()}
  <div
    class="embed-check"
    data-embed-status={loading ? "loading" : result?.status}
  >
    <p role="status" aria-live="polite">
      {#if loading}{text.checking}
      {:else if result?.status === "login-required"}{text.loginRequired}
      {:else if result?.status === "blocked"}{text.blocked}
      {:else if result?.status === "unreachable"}{text.unreachable}
      {:else if result?.status === "embeddable"}{text.embeddable}{/if}
    </p>
    <div class="actions">
      {#if result?.status === "login-required"}
        <button type="button" onclick={login} disabled={loginOpened}
          >{text.login}</button
        >
      {/if}
      <button type="button" onclick={() => attempt++} disabled={loading}>
        <RefreshIcon size={16} />
        {result ? text.recheck : text.check}
      </button>
    </div>
    {#if result?.status === "login-required"}<p class="note">
        {text.anonymousNote}
      </p>{/if}
    {#if loginOpened}<p class="note">{loginManaged ? text.managedReturnFromLogin : text.returnFromLogin}</p>{/if}
    {#if loginNavigationUnavailable}<p class="note" role="alert">{text.tabNavigationRequired}</p>{/if}
  </div>
{/if}

<style>
  .embed-check {
    display: grid;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--theme-panel-card-border, #cbd5e1);
    border-radius: 8px;
    color: var(--theme-panel-text, #0f172a);
  }
  p {
    margin: 0;
    font-size: 16px;
    line-height: 24px;
  }
  .note {
    font-size: 14px;
    line-height: 20px;
    color: var(--theme-panel-text-muted, #475569);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 12px;
    border: 1px solid var(--theme-panel-text-muted, #64748b);
    border-radius: 8px;
    background: var(--theme-panel-field-bg, #fff);
    color: inherit;
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--theme-brand-primary, #2563eb);
    outline-offset: 2px;
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
</style>

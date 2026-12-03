<script lang="ts">
  import AdminGate from "../AdminGate.svelte";
  import SettingsIcon from "../primitives/icons/SettingsIcon.svelte";
  import { language } from "../../lib/language";
  import { openEmbedLogin } from "../../lib/embed/embedding";
  let { url }: { url: string } = $props();
  let unlocked = $state(false);
  let loginOpened = $state(false);
  let loginNavigationUnavailable = $state(false);

  function login() {
    if (!unlocked || loginOpened) return;
    loginOpened = openEmbedLogin(url);
    loginNavigationUnavailable = !loginOpened;
  }
</script>

<section class="login-prompt" aria-label={language.siteLoginRequired}>
  <p role="status">{language.siteLoginRequired}</p>
  {#if unlocked}
    <button type="button" onclick={login} disabled={loginOpened}
      >{language.embedLogin}</button
    >
    {#if loginOpened}<p class="return-note">
        {language.embedReturnFromLogin}
      </p>{/if}
    {#if loginNavigationUnavailable}<p class="return-note" role="alert">{language.embedTabNavigationRequired}</p>{/if}
  {:else}
    <AdminGate onUnlock={() => (unlocked = true)}>
      <button type="button"
        ><SettingsIcon size={28} /> {language.callTeacher}</button
      >
    </AdminGate>
  {/if}
</section>

<style>
  .login-prompt {
    min-height: min(60vh, 500px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 24px;
    padding: 24px;
    background: white;
    color: #0f172a;
    text-align: center;
  }
  p {
    margin: 0;
    font-size: 28px;
    line-height: 1.5;
    max-width: 32ch;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 70px;
    min-width: 70px;
    padding: 12px 24px;
    border: 2px solid #334155;
    border-radius: 16px;
    color: #0f172a;
    background: #f1f5f9;
    font: inherit;
    font-size: 24px;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 3px solid #2563eb;
    outline-offset: 4px;
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .return-note {
    font-size: 24px;
  }
</style>

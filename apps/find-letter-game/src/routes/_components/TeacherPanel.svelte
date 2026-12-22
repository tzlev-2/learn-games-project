<script lang="ts">
  import { AdminGate } from "learn-booster-kit";
  import { device, profile } from "$lib/services/teacher.svelte";
  import { teacherText as t } from "$lib/services/language";
  import OfflinePanel from "$lib/components/OfflinePanel.svelte";
  import DeliveryStatus from "./DeliveryStatus.svelte";

  let panel: HTMLDialogElement;
  let confirming = $state(false);
  let open = $state(false);

  function show() {
    open = true;
    panel.showModal();
  }

  function close() {
    open = false;
    confirming = false;
    if (!device.connected && (device.code || device.busy)) void device.disconnect();
  }
</script>

<AdminGate onUnlock={show}>
  <button type="button" class="action" data-pairing-gate aria-haspopup="dialog">
    {t.manage}
    {#if device.connected}
      <small class="block">{device.tracking ? t.active : t.off}</small>
    {/if}
  </button>
</AdminGate>
<dialog bind:this={panel} onclose={close} aria-label={t.manage} dir="rtl">
  <header class="flex flex-wrap items-center justify-between gap-2">
    <h2 class="text-xl font-bold text-blue-900">{t.manage}</h2>
    <button class="action" onclick={() => panel.close()}>{t.close}</button>
  </header>
  {#if open}
    <p>{t.shared}</p>
    <section class="grid gap-3 rounded-2xl bg-blue-50 p-4">
      {#if device.connected}
        <h3 class="text-xl font-bold">{t.linked} <bdi>{device.nickname}</bdi></h3>
        <p>{t.profile} · <bdi>{profile.name || t.missingProfile}</bdi></p>
        {#if device.expiresAt === null}
          <p>{t.untilRevoked}</p>
        {:else if device.expiresAt}
          <p>{t.valid} {new Date(device.expiresAt).toLocaleString("he-IL")}</p>
        {/if}
        {#if device.otherProfile}<p>{t.otherProfile}</p>{/if}
        <label class="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
          <input
            type="checkbox"
            class="size-5 shrink-0"
            disabled={device.busy || !profile.id}
            checked={device.tracking}
            onchange={(event) => device.setTracking(event.currentTarget.checked)}
          />
          {t.track}
        </label>
        <p>{t.notice}</p>
        <p>{t.separate}</p>
        <DeliveryStatus />
        <div class="flex flex-wrap gap-3">
          {#if confirming}
            <p class="text-red-900">{t.warning}</p>
            <button class="action danger" onclick={() => {
              confirming = false;
              void device.disconnect();
            }}>{t.confirm}</button>
            <button class="action" onclick={() => (confirming = false)}>{t.cancel}</button>
          {:else}
            <button class="action primary" disabled={device.busy || device.download === "loading"}
              onclick={device.refresh}>{t.refresh}</button>
            <button class="action" disabled={device.busy} onclick={() => (confirming = true)}>
              {t.disconnect}
            </button>
          {/if}
        </div>
      {:else}
        <DeliveryStatus />
        {#if device.code}
          <p>{t.complete}</p>
          <strong data-pair-code dir="ltr" class="text-center text-3xl tracking-widest">
            {device.code}
          </strong>
          {#if device.expiresAt}
            <p>{t.valid} {new Date(device.expiresAt).toLocaleTimeString("he-IL")}</p>
          {/if}
          <button class="action primary" disabled={device.busy} onclick={device.claim}>{t.claim}</button>
          <button class="action" onclick={() => device.disconnect()}>{t.cancel}</button>
        {:else}
          <p>{t.start}</p>
          <button class="action primary" disabled={device.busy} onclick={device.pair}>{t.pairing}</button>
        {/if}
      {/if}
    </section>
    <OfflinePanel />
  {/if}
</dialog>

<style>
  dialog {
    margin: auto;
    inline-size: min(34rem, 94vw);
    max-block-size: 90dvh;
    padding: clamp(1rem, 4vw, 1.5rem);
    color: #1e293b;
    background: white;
    border-radius: 1.25rem;
    text-align: start;
    overflow-wrap: anywhere;
    overscroll-behavior: contain;
  }
  dialog[open] {
    display: grid;
    gap: 1rem;
  }
  dialog::backdrop {
    background: rgb(15 23 42 / 45%);
  }
  .action {
    border: 1px solid #1e40af;
    color: #1e3a8a;
    min-height: 44px;
    background: white;
    padding: 0.6rem 1rem;
    border-radius: 1rem;
    font-weight: 700;
    cursor: pointer;
  }
  .primary {
    background: #1e40af;
    color: white;
  }
  .danger {
    color: #991b1b;
    border-color: currentColor;
  }
  :focus-visible {
    outline: 3px solid #1e40af;
    outline-offset: 3px;
  }
  button:disabled {
    opacity: 0.6;
    cursor: wait;
  }
</style>

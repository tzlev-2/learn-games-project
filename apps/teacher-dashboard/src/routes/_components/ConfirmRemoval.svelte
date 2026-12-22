<script lang="ts">
  import { onMount } from 'svelte';
  import { lang as t, privacyText as p } from '$lib/language';
  import type { Workspace } from '$lib/contracts';
  import type { PrivacySummary } from '$lib/privacy';

  let {
    workspace,
    learnerId,
    nickname,
    cleanup,
    cancel,
    approve
  }: {
    workspace: Workspace;
    learnerId: string;
    nickname?: string;
    cleanup?: PrivacySummary;
    cancel: () => void;
    approve: () => void;
  } = $props();
  let dialog: HTMLDialogElement;
  const title = $derived(cleanup ? p.cleanup : nickname ? p.erase : p.resume);
  const action = $derived(cleanup ? p.confirmCleanup : nickname ? p.confirmErase : p.confirmResume);
  onMount(() => dialog.showModal());
</script>

<dialog
  bind:this={dialog}
  onclose={cancel}
  aria-labelledby="removal-title"
  aria-describedby="removal-effect"
>
  <div class="stack">
    <h2 id="removal-title">{title}</h2>
    <div id="removal-effect" class="grid gap-3">
      <strong
        ><bdi>{workspace.name}</bdi>{#if nickname}
          · <bdi>{nickname}</bdi>{/if}</strong
      >
      <p>{p.identifier} <bdi dir="ltr">{learnerId}</bdi></p>
      {#if cleanup && cleanup.before !== null}
        <p>{p.cutoff} <bdi>{p.cutoffTime(cleanup.before)}</bdi>. {p.eligible(cleanup.eligible)}</p>
      {/if}
      <p>{cleanup ? p.cleanupEffect : p.eraseEffect}</p>
      <small>{p.copies}</small>
    </div>
    <div class="actions">
      <button onclick={() => dialog.close()}>{t.cancel}</button>
      <button
        class="danger"
        onclick={() => {
          dialog.close();
          approve();
        }}>{action}</button
      >
    </div>
  </div>
</dialog>

<script lang="ts">
  import { onMount } from 'svelte';
  import { X, ArrowLeft, ArrowRight } from '$lib/icons';
  import { defaultMedia } from 'learning-platform/defaults';
  import { lang as t } from '$lib/language';
  import type { Workspace } from '$lib/contracts';
  import type { Draft } from '$lib/words';
  import WordMedia from './WordMedia.svelte';

  let {
    workspace,
    expire,
    draft,
    ready = false,
    close
  }: {
    workspace: Workspace;
    expire: () => void;
    draft: Draft;
    ready?: boolean;
    close: () => void;
  } = $props();
  let dialog: HTMLDialogElement;
  let index = $state(0);
  let item = $derived(draft.items[index]);
  let attempt = $state('');
  function go(next: number) {
    index = next;
    attempt = '';
  }
  onMount(() => dialog.showModal());
</script>

<dialog bind:this={dialog} onclose={close} aria-labelledby="preview-title">
  <div class="stack">
    <div class="row">
      <h2 id="preview-title">{t.preview}</h2>
      <button class="plain icon" aria-label={t.close} onclick={() => dialog.close()}><X /></button>
    </div>
    <p>{t.demo}</p>
    <div class="demo">
      <small>{draft.title} · <bdi>{index + 1} / {draft.items.length}</bdi></small>
      {#key index}
        <WordMedia {workspace} {expire} {item} files={ready ? defaultMedia(item.id) : undefined} />
        <strong>{item.vocalizedText || item.text}</strong>
      {/key}
      <label>{t.try}<input autocomplete="off" spellcheck="false" bind:value={attempt} /></label>
      <p role="status">
        {attempt === item.text ? t.right : item.text.startsWith(attempt) ? '' : t.wrong}
      </p>
    </div>
    <div class="row">
      <button disabled={!index} onclick={() => go(index - 1)}><ArrowRight />{t.prev}</button>
      {#if index + 1 < draft.items.length}
        <button class="primary" onclick={() => go(index + 1)}>{t.next}<ArrowLeft /></button>
      {:else}
        <button class="primary" onclick={() => dialog.close()}>{t.finish}</button>
      {/if}
    </div>
  </div>
</dialog>

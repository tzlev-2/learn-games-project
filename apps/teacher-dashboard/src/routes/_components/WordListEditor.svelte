<script lang="ts">
  import { tick } from 'svelte';
  import { Plus, X } from '$lib/icons';
  import { lang as t } from '$lib/language';
  import { newId } from '$lib/api';
  import type { Workspace } from '$lib/contracts';
  import { maxWords, replaceFile, type Word } from '$lib/words';
  import WordMedia from './WordMedia.svelte';

  let {
    items = $bindable(),
    workspace,
    expire,
    upload,
    changed
  }: {
    items: Word[];
    workspace: Workspace;
    expire: () => void;
    upload: (index: number, kind: 'image' | 'audio', input: HTMLInputElement) => void;
    changed: () => void;
  } = $props();
  let list: HTMLDivElement;

  async function focusWord(index: number) {
    changed();
    await tick();
    list?.querySelectorAll<HTMLInputElement>('[data-word-target]')[index]?.focus();
  }

  function add() {
    if (items.length >= maxWords) return;
    items.push({ id: newId(), type: 'word', text: '' });
    void focusWord(items.length - 1);
  }

  function remove(index: number) {
    if (items.length <= 1) return;
    const item = items[index];
    const filled = item.text || item.vocalizedText || item.spokenText || item.image || item.audio;
    if (filled && !confirm(t.confirmRemoveWord(index + 1))) return;
    items.splice(index, 1);
    void focusWord(Math.min(index, items.length - 1));
  }
</script>

<div class="stack" bind:this={list}>
  {#each items as item, index (item.id)}
    <fieldset class="card-edit">
      <legend>{t.word} {index + 1}</legend>
      <div class="word-fields">
        <label
          >{t.target}<input
            data-word-target
            required
            maxlength="256"
            bind:value={item.text}
          /></label
        >
        <label
          >{t.vocalized}<input
            maxlength="256"
            placeholder={t.optional}
            bind:value={item.vocalizedText}
          /></label
        >
        <label
          >{t.spoken}<input
            maxlength="256"
            placeholder={t.optional}
            bind:value={item.spokenText}
          /></label
        >
      </div>
      <div class="actions">
        {#each ['image', 'audio'] as const as kind}
          <label class="upload"
            >{item[kind] ? t.change : '+'}
            {t[kind]}<input
              aria-label={t[kind]}
              type="file"
              accept={kind === 'image'
                ? 'image/png,image/jpeg'
                : 'audio/mpeg,audio/wav,audio/x-wav'}
              onchange={(e) => upload(index, kind, e.currentTarget)}
            /></label
          >
          {#if item[kind]}
            <button
              type="button"
              class="danger plain"
              onclick={() => {
                items[index] = replaceFile(item, kind);
                changed();
              }}
            >
              {kind === 'image' ? t.removeImage : t.removeAudio}
            </button>
          {/if}
        {/each}
        {#if items.length > 1}
          <button type="button" class="danger plain remove-word" onclick={() => remove(index)}>
            <X />{t.removeWord(index + 1)}
          </button>
        {/if}
      </div>
      {#if item.image || item.audio}<WordMedia {workspace} {expire} {item} />{/if}
    </fieldset>
  {/each}
  {#if items.length < maxWords}
    <button type="button" onclick={add}><Plus />{t.addWord}</button>
  {:else}
    <p role="status">{t.wordLimit(maxWords)}</p>
  {/if}
</div>

<style>
  .remove-word {
    margin-inline-start: auto;
  }
</style>

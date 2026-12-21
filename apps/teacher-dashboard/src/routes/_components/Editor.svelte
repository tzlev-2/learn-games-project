<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { ArrowRight, Eye, BookUp } from '$lib/icons';
  import { pin, type Edition, type Pin } from 'learning-platform';
  import { lang as t, messages } from '$lib/language';
  import { createClient, workspacePath, newId } from '$lib/api';
  import { edition, resource, type Workspace } from '$lib/contracts';
  import { asDraft, prepare, replaceFile, type Draft } from '$lib/words';
  import Comparison from './Comparison.svelte';
  import Preview from './Preview.svelte';
  import WordMedia from './WordMedia.svelte';

  let {
    workspace,
    expire,
    editing,
    published,
    back,
    dirty = $bindable()
  }: {
    workspace: Workspace;
    expire: () => void;
    editing: { id: string; expected: number; draft: Draft };
    published: (ref: Pin) => Promise<void>;
    back: () => void;
    dirty: boolean;
  } = $props();
  let draft = $state<Draft>(untrack(() => $state.snapshot(editing.draft)));
  let revision = $state(untrack(() => editing.expected));
  let latest = $state<Edition>();
  let compare = $state(false);
  let preview = $state<Draft>();
  let error = $state('');
  let busy = $state(false);
  let uploading = $state(false);
  const api = createClient(() => expire());
  const root = $derived(workspacePath(workspace.id));
  onDestroy(api.close);

  async function upload(index: number, kind: 'image' | 'audio', input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const allowed =
      kind === 'image' ? ['image/jpeg', 'image/png'] : ['audio/mpeg', 'audio/wav', 'audio/x-wav'];
    if (!file.size || !allowed.includes(file.type)) {
      error = t.badFile;
      return;
    }
    error = '';
    uploading = true;
    const body = file.type === 'audio/x-wav' ? file.slice(0, file.size, 'audio/wav') : file;
    const result = await api.request(root + '/media', resource, { method: 'POST', body });
    if (result.ok) {
      draft.items[index] = replaceFile(draft.items[index], kind, result.value);
      dirty = true;
    } else error = messages[result.reason];
    uploading = false;
  }
  async function save(action: 'preview' | 'publish' | 'copy') {
    error = '';
    const data = prepare(draft, action === 'copy' ? 0 : revision);
    if (!data.ok) {
      error = messages[data.reason];
      return;
    }
    if (action === 'preview') {
      preview = data.value;
      return;
    }
    busy = true;
    const path = root + '/content/' + encodeURIComponent(action === 'copy' ? newId() : editing.id);
    const result = await api.request(path, pin, { method: 'PUT', body: data.value });
    if (result.ok) {
      await published(result.value);
      return;
    }
    if (result.reason === 'conflict') {
      compare = true;
      const server = await api.request(path, edition);
      if (server.ok) latest = server.value;
      else error = messages[server.reason];
    } else error = messages[result.reason];
    busy = false;
  }
  function reset() {
    const server = latest && asDraft(latest);
    if (!server || !latest) {
      error = t.unsupported;
      return;
    }
    if (!confirm(t.discard)) return;
    draft = server;
    revision = latest.revision;
    dirty = compare = false;
    latest = undefined;
    error = '';
  }
</script>

<div class="stack">
  <div class="row">
    <h2>
      {revision ? t.edit : t.addCollection}
      {#if revision}<small>{t.version} {revision}</small>{/if}
    </h2>
    <button disabled={busy || uploading} onclick={back}><ArrowRight />{t.back}</button>
  </div>
  <form
    class="panel stack"
    autocomplete="off"
    oninput={() => (dirty = true)}
    onsubmit={(e) => {
      e.preventDefault();
      if (!compare) void save('publish');
    }}
  >
    <fieldset class="stack" disabled={busy || uploading}>
      <label>{t.name}<input required maxlength="256" bind:value={draft.title} /></label>
      <p>{t.mediaHelp}</p>
      {#each draft.items as item, index}
        <fieldset class="card-edit">
          <legend>{t.word} {index + 1}</legend>
          <div class="word-fields">
            <label>{t.target}<input required maxlength="256" bind:value={item.text} /></label>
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
                    draft.items[index] = replaceFile(item, kind);
                    dirty = true;
                  }}
                >
                  {kind === 'image' ? t.removeImage : t.removeAudio}
                </button>
              {/if}
            {/each}
          </div>
          {#if item.image || item.audio}<WordMedia {workspace} {expire} {item} />{/if}
        </fieldset>
      {/each}
    </fieldset>
    {#if error}<p role="alert">{error}</p>{/if}
    {#if compare}<Comparison {latest} {workspace} {expire} />{/if}
    <div class="actions">
      {#if uploading || busy}<p role="status">{uploading ? t.upload : t.saving}</p>{/if}
      <button type="button" disabled={busy || uploading} onclick={() => save('preview')}
        ><Eye />{t.preview}</button
      >
      {#if compare}
        {#if latest}<button type="button" disabled={busy || uploading} onclick={reset}
            >{t.load}</button
          >{/if}
        <button
          type="button"
          class="primary"
          disabled={busy || uploading}
          onclick={() => save('copy')}>{t.copy}</button
        >
      {:else}
        <button class="primary" disabled={busy || uploading}><BookUp />{t.publish}</button>
      {/if}
    </div>
  </form>
</div>
{#if preview}<Preview
    {workspace}
    {expire}
    draft={preview}
    close={() => (preview = undefined)}
  />{/if}

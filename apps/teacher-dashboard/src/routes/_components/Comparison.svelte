<script lang="ts">
  import type { Edition } from 'learning-platform';
  import { lang as t } from '$lib/language';
  import type { Workspace } from '$lib/contracts';
  import WordMedia from './WordMedia.svelte';
  let {
    latest,
    workspace,
    expire
  }: { latest?: Edition; workspace: Workspace; expire: () => void } = $props();
</script>

<p role="alert">{t.clash}</p>
{#if latest}
  <h3>{t.latest} · {t.version} {latest.revision}</h3>
  <strong>{latest.title}</strong>
  {#each latest.items as item}
    {#if item.type === 'word'}
      <div class="row">
        <bdi>{item.text} · {item.vocalizedText ?? ''} · {item.spokenText ?? ''}</bdi>
        <WordMedia {workspace} {expire} {item} />
      </div>
    {/if}
  {/each}
{/if}

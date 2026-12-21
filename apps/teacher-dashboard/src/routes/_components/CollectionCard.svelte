<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Row } from '$lib/catalog';
  import { History } from '$lib/icons';
  import { lang as t } from '$lib/language';
  let {
    row,
    busy,
    history,
    children
  }: { row: Row; busy: boolean; history: (row: Row, n: number) => void; children: Snippet } =
    $props();
</script>

<article class="panel stack">
  <div class="row">
    <h3>{row.data.title} <small>{t.version} {row.data.revision}</small></h3>
    {#if row.data.revision > 1}
      <button disabled={busy} class="plain" onclick={() => history(row, row.data.revision - 1)}
        ><History />{t.prior}</button
      >
    {/if}
  </div>
  <div class="words">
    {#each row.data.items as item}<span
        >{item.type === 'word' ? item.vocalizedText || item.text : item.prompt}</span
      >{/each}
  </div>
  {#if row.personal}
    <p class="assigned">
      {t.assigned} · {t.assignedVersion}
      {row.personal.revision}
      {#if row.personal.source}
        · {t.sourceVersion} {row.personal.source.revision}{/if}
    </p>
  {:else}<small>{t.unassigned}</small>{/if}
  {@render children()}
</article>

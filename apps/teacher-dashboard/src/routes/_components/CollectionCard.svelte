<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Row } from '$lib/catalog';
  import { Eye, EyeOff, History } from '$lib/icons';
  import { lang as t } from '$lib/language';
  let {
    row,
    busy,
    history,
    hidden,
    conceal,
    children
  }: {
    row: Row;
    busy: boolean;
    history: (row: Row, n: number) => void;
    hidden: boolean;
    conceal: (hidden: boolean) => void;
    children: Snippet;
  } = $props();
</script>

<article class="panel stack">
  <div class="row">
    <h4>{row.data.title} <small>{t.version} {row.data.revision}</small></h4>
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
    <div class="row">
      <p class="assigned">
        {t.assigned} · {t.assignedVersion}
        {row.personal.revision}
        {#if row.personal.source}
          · {t.sourceVersion} {row.personal.source.revision}{/if}
        {#if hidden}· {t.concealed}{/if}
      </p>
      <button
        class="plain"
        disabled={busy}
        aria-label={(hidden ? t.reveal : t.conceal) + ': ' + row.data.title}
        onclick={() => conceal(!hidden)}
        >{#if hidden}<Eye />{t.reveal}{:else}<EyeOff />{t.conceal}{/if}</button
      >
    </div>
  {:else}<small>{t.unassigned}</small>{/if}
  {@render children()}
</article>

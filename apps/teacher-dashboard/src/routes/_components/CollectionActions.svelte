<script lang="ts">
  import { Pencil, Send } from '$lib/icons';
  import type { Edition } from 'learning-platform';
  import { lang as t } from '$lib/language';
  import { asDraft, prepare, type Draft } from '$lib/words';
  import type { Row } from '$lib/catalog';
  let {
    row,
    source,
    busy,
    prior = false,
    edit,
    assign,
    show
  }: {
    row: Row;
    source: Edition;
    busy: boolean;
    prior?: boolean;
    edit: (row: Row, source: Edition) => void;
    assign: (row: Row, source: Edition) => void;
    show: (draft: Draft) => void;
  } = $props();
  let draft = $derived(asDraft(source));
</script>

{#if draft}
  <div class="actions">
    <button disabled={busy} onclick={() => show(draft)}>{t.preview}</button>
    <button disabled={busy} onclick={() => edit(row, source)}
      ><Pencil />{prior ? t.restore : t.edit}</button
    >
    <button
      class="primary"
      disabled={busy || !prepare(draft, 0).ok}
      onclick={() => assign(row, source)}><Send />{t.assign}</button
    >
  </div>
{:else}
  <small>{t.unsupported}</small>
{/if}

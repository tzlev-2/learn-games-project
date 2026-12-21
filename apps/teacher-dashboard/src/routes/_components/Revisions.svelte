<script lang="ts">
  import { untrack } from 'svelte';
  import type { Edition } from 'learning-platform';
  import type { Row } from '$lib/catalog';
  import type { Draft } from '$lib/words';
  import { lang as t } from '$lib/language';
  import CollectionActions from './CollectionActions.svelte';
  let {
    row,
    snapshot,
    busy,
    history,
    edit,
    assign,
    show
  }: {
    row: Row;
    snapshot?: Edition;
    busy: boolean;
    history: (row: Row, n: number) => void;
    edit: (row: Row, source: Edition) => void;
    assign: (row: Row, source: Edition) => void;
    show: (draft: Draft) => void;
  } = $props();
  let revision = $state(untrack(() => row.data.revision - 1));
</script>

<section class="panel stack">
  <h3>{row.data.title}</h3>
  <form
    class="formline"
    onsubmit={(e) => {
      e.preventDefault();
      history(row, revision);
    }}
  >
    <label
      >{t.version}<input
        required
        type="number"
        min="1"
        max={row.data.revision}
        bind:value={revision}
      /></label
    >
    <button disabled={busy}>{t.readVersion}</button>
  </form>
  {#if snapshot}
    <strong>{snapshot.title} · {t.version} {snapshot.revision}</strong>
    <p>
      {snapshot.items
        .map((i) => (i.type === 'word' ? i.vocalizedText || i.text : i.prompt))
        .join(' · ')}
    </p>
    <CollectionActions {busy} {row} source={snapshot} {edit} {assign} {show} prior />
  {/if}
</section>

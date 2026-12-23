<script lang="ts">
  import { defaultId, defaultShelves } from 'learning-platform/defaults';
  import { BookOpen, Eye, EyeOff } from '$lib/icons';
  import { lang as t } from '$lib/language';
  import type { Draft } from '$lib/words';

  let {
    name,
    hidden,
    busy,
    problem,
    conceal,
    show
  }: {
    name: string;
    hidden: string[];
    busy: boolean;
    problem?: { group: string; text: string };
    conceal: (group: string, ids: string[], hidden: boolean) => void;
    show: (draft: Draft) => void;
  } = $props();

  const shelves = $derived(
    defaultShelves.map(({ id, name, boxes }) => {
      const rows = boxes.map((box) => {
        const id = defaultId(box.id);
        const items = box.cards.map(({ id, word }) => ({ id, type: 'word' as const, text: word }));
        return { id, title: box.name, items, off: hidden.includes(id) };
      });
      return { id, name, rows, off: rows.every((row) => row.off) };
    })
  );
</script>

<section class="stack" aria-labelledby="ready-title">
  <h3 id="ready-title">{t.ready}</h3>
  <p>{t.readyHelp(name)}</p>
  {#each shelves as shelf (shelf.id)}
    <article class="panel ready">
      <div class="row">
        <h4>{shelf.name}</h4>
        <button
          class="plain"
          disabled={busy}
          aria-label={(shelf.off ? t.revealAll : t.concealAll) + ': ' + shelf.name}
          onclick={() =>
            conceal(
              shelf.id,
              shelf.rows.map((row) => row.id),
              !shelf.off
            )}>{shelf.off ? t.revealAll : t.concealAll}</button
        >
      </div>
      {#if problem?.group === shelf.id}<p role="alert">{problem.text}</p>{/if}
      {#each shelf.rows as { id, title, items, off } (id)}
        <div class="entry row" class:off>
          <div class="summary">
            <strong>{title}</strong>
            {#if off}<small class="badge">{t.concealed}</small>{/if}
            <p>{items.map((item) => item.text).join(' · ')}</p>
          </div>
          <div class="actions">
            <button
              class="plain"
              aria-label={t.preview + ': ' + title}
              onclick={() => show({ title, items })}><BookOpen />{t.preview}</button
            >
            <button
              disabled={busy}
              aria-label={(off ? t.reveal : t.conceal) + ': ' + title}
              onclick={() => conceal(shelf.id, [id], !off)}
              >{#if off}<Eye />{t.reveal}{:else}<EyeOff />{t.conceal}{/if}</button
            >
          </div>
        </div>
      {/each}
    </article>
  {/each}
</section>

<style>
  .ready > .row:first-child {
    padding-block-end: 0.6rem;
  }
  .summary {
    flex: 1 1 16rem;
  }
  .off strong,
  .off p {
    opacity: 0.85;
  }
  .badge {
    margin-inline-start: 0.5rem;
    padding: 0.1rem 0.6rem;
    border-radius: 1rem;
    background: #f5eddb;
    color: #75421d;
  }
</style>

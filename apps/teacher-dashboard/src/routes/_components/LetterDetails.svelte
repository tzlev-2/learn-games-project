<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { lang, letters as t, messages } from '$lib/language';
  import { createClient } from '$lib/api';
  import { letterTimeline } from '$lib/reports';
  import { card, type Choice, type LetterSession } from '$lib/letter-contracts';
  import type { Learner } from '$lib/contracts';
  let {
    session,
    student,
    root,
    expire
  }: {
    session: LetterSession;
    student: Learner;
    root: string;
    expire: () => void;
  } = $props();
  const api = createClient(() => expire());
  let rows = $state.raw<Choice[]>();
  let error = $state('');
  onMount(() => {
    void letterTimeline(api, root, student, session).then((result) => {
      if (result.ok) rows = result.value;
      else error = messages[result.reason];
    });
  });
  onDestroy(api.close);
</script>

{#if error}
  <p role="alert">{error}</p>
{:else if rows}
  <ol>
    {#each rows as { sequence, question, board, data } (sequence)}
      <li class="entry">
        <div class="row">
          <strong>{t.question} {question} · {t.attempt} {data.attempt}</strong>
          <span class:assigned={data.correct}>
            {data.correct ? (data.attempt > 1 ? t.correctedChoice : t.match) : t.miss}
          </span>
        </div>
        {#if board}
          <small
            >{t.board} · <bdi dir="ltr">{board.grid}</bdi> · {t.size(board.ids.length)} · {t.voice(
              board.voice
            )}</small
          >
          <ol class="tiles">
            {#each board.ids as id}
              {@const pair = card(id)}
              <li class:picked={id === data.selected}>
                <bdi>{pair?.display}</bdi>
                <span class="sr-only">{pair?.letter.name} {pair?.vowel.displayName}</span>
                {#if id === data.target}<span>{t.target}</span>{/if}
                {#if id === data.selected}<span>{t.choice}</span>{/if}
              </li>
            {/each}
          </ol>
          {#if data.attempt === 1}<small>{t.firstTime} · {t.ms(data.elapsedMs)}</small>{/if}
        {:else}
          <p>{t.legacyChoice}</p>
          <p>{t.target} <bdi>{data.target}</bdi> · {t.choice} <bdi>{data.selected}</bdi></p>
        {/if}
      </li>
    {/each}
  </ol>
{:else}
  <p role="status">{lang.loading}</p>
{/if}

<style>
  .tiles {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-block: 0.6rem;
  }
  .tiles li {
    min-width: 3.75rem;
    text-align: center;
    background: var(--paper);
    border-radius: 0.55rem;
    padding: 0.3rem;
  }
  .tiles bdi {
    font-size: 1.7rem;
    line-height: 1.6;
  }
  .tiles span {
    display: block;
    font-size: 0.88rem;
  }
  .tiles .picked {
    background: var(--wash);
    box-shadow: inset 0 0 0 2px var(--green);
  }
</style>

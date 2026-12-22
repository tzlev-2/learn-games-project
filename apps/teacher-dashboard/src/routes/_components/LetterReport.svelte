<script lang="ts">
  import { ChevronDown, ChevronUp, Clock3 } from '$lib/icons';
  import { lang, letters as t, dateText } from '$lib/language';
  import { access } from '$lib/reports';
  import { card, type LetterSession } from '$lib/letter-contracts';
  import { letterScore, repeatedChoices } from '$lib/letter-report';
  import type { Learner } from '$lib/contracts';
  import LetterStats from './LetterStats.svelte';
  import LetterMatrix from './LetterMatrix.svelte';
  import LetterTrends from './LetterTrends.svelte';
  import LetterConditions from './LetterConditions.svelte';
  import LetterDetails from './LetterDetails.svelte';
  let {
    sessions,
    root,
    student,
    expire
  }: {
    sessions: LetterSession[];
    root: string;
    student: Learner;
    expire: () => void;
  } = $props();
  const groups = $derived(sessions.flatMap(({ info }) => info.letters.groups));
  const legacy = $derived(sessions.reduce((sum, { info }) => sum + info.letters.legacy, 0));
  const confusions = $derived(repeatedChoices(sessions));
  const rights = $derived(access(student));
  let selected = $state('');
  let limit = $state(10);
</script>

<section class="panel stack">
  <div class="row">
    <h3>{t.title} · {t.game}</h3>
    <small class="actions"><Clock3 />{t.sync} {dateText(sessions[0].info.updatedAt)}</small>
  </div>
  <LetterStats score={letterScore(groups)} {legacy} large />
  <div>
    <p>{t.limit}</p>
    <details>
      <summary>{t.more}</summary>
      <p>{t.explanation}</p>
      <p>{t.exclusion}</p>
      <p>{t.timing}</p>
    </details>
  </div>
</section>
{#if groups.length}
  <LetterMatrix {groups} {sessions} />
  <section class="panel stack">
    <h3>{t.confusions}</h3>
    <p>{t.confusionsHint}</p>
    {#if confusions.length}
      <ul>
        {#each confusions as item}
          <li class="entry row">
            {#each ['target', 'choice'] as const as key}
              {@const pair = card(item[key])}
              <div class="actions">
                <small>{t[key]}</small>
                <bdi class="glyph">{pair?.display}</bdi>
                <span>{pair?.letter.name} · {pair?.vowel.displayName}</span>
              </div>
            {/each}
            <strong>{t.times(item.count)}</strong>
          </li>
        {/each}
      </ul>
    {:else}
      <small>{t.noConfusions}</small>
    {/if}
  </section>
  <LetterTrends {sessions} />
{/if}
<section class="panel stack">
  <h3>{t.sessions}</h3>
  <p>{t.order} {lang.sync}</p>
  {#each sessions.slice(0, limit) as session, i (session.id)}
    {@const data = session.info.letters}
    <article class="entry stack">
      <div class="row">
        <strong>{lang.session} {sessions.length - i}</strong>
        <small>{t.sync} {dateText(session.info.updatedAt)}</small>
      </div>
      <LetterStats score={letterScore(data.groups)} legacy={data.legacy} />
      {#if data.medianMs !== null}
        <small>{t.median} · <strong>{t.ms(data.medianMs)}</strong></small>
      {/if}
      {#if data.groups.length}
        <details>
          <summary>{t.conditions}</summary>
          <LetterConditions groups={data.groups} />
        </details>
      {/if}
      {#if rights.events}
        <button
          aria-expanded={selected === session.id}
          onclick={() => (selected = selected === session.id ? '' : session.id)}
        >
          {#if selected === session.id}<ChevronUp />{lang.hide}{:else}<ChevronDown
            />{lang.details}{/if}
        </button>
        {#if selected === session.id}
          <LetterDetails {session} {student} {root} {expire} />
        {/if}
      {/if}
    </article>
  {/each}
  {#if limit < sessions.length}
    <button onclick={() => (limit += 10)}>{t.showMore}</button>
  {/if}
</section>

<style>
  summary {
    cursor: pointer;
    color: var(--green);
    font-weight: 500;
    min-height: 44px;
    padding-block: 0.6rem;
  }
  summary:hover {
    text-decoration: underline;
  }
  details p + p {
    margin-block-start: 0.6rem;
  }
  .glyph {
    font-size: 1.65rem;
    line-height: 1.6;
  }
  article.stack {
    gap: 0.75rem;
  }
  @media (max-width: 680px) {
    li.row {
      display: grid;
      gap: 0.3rem;
    }
  }
</style>

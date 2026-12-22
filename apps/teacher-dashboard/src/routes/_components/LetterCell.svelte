<script lang="ts">
  import { onMount } from 'svelte';
  import { X } from '$lib/icons';
  import { lang, letters as t, dateText } from '$lib/language';
  import type { LetterVowelPair } from 'learn-booster-kit/content/hebrew-letters';
  import type { LetterSession } from '$lib/letter-contracts';
  import type { Focus, LetterScore } from '$lib/letter-report';
  import LetterConditions from './LetterConditions.svelte';
  import LetterStats from './LetterStats.svelte';
  let {
    pair,
    sessions,
    score,
    focus,
    close
  }: {
    pair: LetterVowelPair;
    sessions: LetterSession[];
    score: LetterScore;
    focus: Focus;
    close: () => void;
  } = $props();
  let dialog: HTMLDialogElement;
  onMount(() => dialog.showModal());
</script>

<dialog bind:this={dialog} onclose={close} aria-labelledby="letter-title">
  <div class="stack">
    <div class="row">
      <h2 id="letter-title">
        <bdi class="glyph">{pair.display}</bdi>
        {pair.letter.name} · {pair.vowel.displayName}
      </h2>
      <button class="plain icon" aria-label={lang.close} onclick={() => dialog.close()}
        ><X /></button
      >
    </div>
    <strong>{t.filters[focus]}</strong>
    <LetterStats {score} />
    <h3>{t.allConditions}</h3>
    {#each sessions as session, i}
      {@const matches = session.info.letters.groups.filter((g) => g.target === pair.id)}
      {#if matches.length}
        <div>
          <div class="row">
            <strong>{lang.session} {sessions.length - i}</strong>
            <small>{t.sync} {dateText(session.info.updatedAt)}</small>
          </div>
          <LetterConditions groups={matches} />
        </div>
      {/if}
    {/each}
  </div>
</dialog>

<style>
  .glyph {
    font-size: 2rem;
    line-height: 1.55;
  }
</style>

<script lang="ts">
  import { letters as t } from '$lib/language';
  import { card, type Group } from '$lib/letter-contracts';
  import { included, smallSample } from '$lib/letter-report';
  let { groups }: { groups: Group[] } = $props();
</script>

<ul>
  {#each groups as group}
    {@const pair = card(group.target)}
    <li class="entry">
      <div class="actions">
        <bdi class="target">{pair?.display}</bdi>
        <strong>{pair?.letter.name} · {pair?.vowel.displayName}</strong>
        {#if group.size > 1}<span>{t.contrasts[group.contrast]}</span>{/if}
      </div>
      <small
        ><bdi dir="ltr">{group.grid}</bdi> · {t.size(group.size)} · {t.voice(group.voice)}</small
      >
      {#if included(group)}
        <div class="actions">
          <span>{t.correct} · {t.ratio(group.firstCorrect, group.questions)}</span>
          {#if group.questions < smallSample}<small>{t.sample}</small>{/if}
          <small>{t.errors} · {group.errors}</small>
          <small>{t.corrected} · {group.corrected}</small>
        </div>
      {:else}
        <p>
          {t.excluded} · {group.ambiguous ? t.ambiguous : t.single} · {t.recorded(group.questions)}
        </p>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .target {
    font-size: 1.55rem;
    line-height: 1.6;
  }
</style>

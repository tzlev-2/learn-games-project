<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { lang as t, messages, dateText } from '$lib/language';
  import { createClient } from '$lib/api';
  import type { Learner } from '$lib/contracts';
  import { timeline, type Session, type Timeline } from '$lib/reports';
  let {
    root,
    student,
    expire,
    session
  }: { root: string; student: Learner; expire: () => void; session: Session } = $props();
  const api = createClient(() => expire());
  let data = $state<Timeline>();
  let error = $state('');
  onMount(() => {
    void timeline(api, root, student, session).then((result) => {
      if (result.ok) data = result.value;
      else error = messages[result.reason];
    });
  });
  onDestroy(api.close);
</script>

{#if error}
  <p role="alert">{error}</p>
{:else if data}
  <ol>
    {#each data.activity as row}
      <li class="entry row">
        <div>{t.eventNames.get(row.type)} · <bdi>{row.data.word}</bdi></div>
        <small>{dateText(row.at)}</small>
      </li>
    {:else}
      <li>{t.noEvents}</li>
    {/each}
  </ol>
  {#if data.redacted}
    <p>{t.hidden}</p>
  {:else}
    <h3>{t.typing}</h3>
    <strong>{t.corrections} · {data.edits.filter((edit) => edit.correction).length}</strong>
    <ol>
      {#each data.edits as edit}
        <li class="entry">
          <strong>{edit.word}</strong> · {t.position}
          {edit.position}
          {#if edit.removed}
            · {t.removed} <bdi>{edit.removed}</bdi>{/if}
          {#if edit.added}
            · {t.added} <bdi>{edit.added}</bdi>{/if}
          {#if edit.errorAt}
            · {t.errorAt} {edit.errorAt}{/if}
          {#if edit.blocked}
            · {t.blocked}{/if}
          {#if edit.correction}
            · <strong class="assigned">{t.correction} {t[edit.correction]}</strong>{/if}
        </li>
      {:else}
        <li>{t.noEdits}</li>
      {/each}
    </ol>
  {/if}
{:else}
  <p role="status">{t.loading}</p>
{/if}

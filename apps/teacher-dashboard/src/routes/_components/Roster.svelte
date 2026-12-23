<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Users, Plus, RefreshCw } from '$lib/icons';
  import { lang as t } from '$lib/language';
  import type { Learner } from '$lib/contracts';
  let {
    rows,
    student,
    select,
    reload,
    owner,
    pending,
    add
  }: {
    rows: Learner[];
    student: Learner;
    select: (student: Learner) => void;
    reload: () => void;
    owner: boolean;
    pending: Snippet;
    add: () => void;
  } = $props();
  const duplicates = $derived.by(() => {
    const seen = new Set<string>();
    const repeated = new Set<string>();
    for (const { nickname } of rows) {
      const name = nickname.normalize();
      if (seen.has(name)) repeated.add(name);
      seen.add(name);
    }
    return repeated;
  });
  function displayName(row: Learner) {
    return owner && duplicates.has(row.nickname.normalize())
      ? row.nickname + ' · ' + row.id
      : row.nickname;
  }
</script>

<aside class="panel">
  <div class="row">
    <h2><Users />{t.students}</h2>
    <button class="plain icon" aria-label={t.refresh} title={t.refresh} onclick={reload}
      ><RefreshCw /></button
    >
  </div>
  <div class="roster">
    {#each rows as row (row.id)}
      <button
        class="plain"
        aria-current={student.id === row.id ? 'true' : undefined}
        onclick={() => {
          if (student?.id !== row.id) select(row);
        }}
      >
        <span class="avatar" aria-hidden="true">{Array.from(row.nickname)[0]}</span>
        <span
          ><bdi>{displayName(row)}</bdi>{#if row.group}<small class="group"
              ><bdi>{row.group}</bdi></small
            >{/if}</span
        >
      </button>
    {/each}
  </div>
  <select
    class="mobile"
    aria-label={t.student}
    value={student.id}
    onchange={(e) => {
      const row = rows.find((r) => r.id === e.currentTarget.value);
      if (row) select(row);
      e.currentTarget.value = student?.id ?? '';
    }}
  >
    {#each rows as row}<option value={row.id}
        >{displayName(row)}{row.group ? ' · ' + row.group : ''}</option
      >{/each}
  </select>
  {#if owner}<button class="add" onclick={add}><Plus />{t.newStudent}</button>{/if}
  {@render pending()}
</aside>

<style>
  .group {
    display: block;
    font-weight: 400;
  }
</style>

<script lang="ts">
  import { Users, Plus, RefreshCw } from '$lib/icons';
  import { lang as t } from '$lib/language';
  import type { Learner } from '$lib/contracts';
  let {
    rows,
    student,
    select,
    reload,
    owner,
    add
  }: {
    rows: Learner[];
    student: Learner;
    select: (student: Learner) => void;
    reload: () => void;
    owner: boolean;
    add: () => void;
  } = $props();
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
        <span class="avatar">{Array.from(row.nickname)[0]}</span><bdi>{row.nickname}</bdi>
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
    {#each rows as row}<option value={row.id}>{row.nickname}</option>{/each}
  </select>
  {#if owner}<button class="add" onclick={add}><Plus />{t.newStudent}</button>{/if}
</aside>

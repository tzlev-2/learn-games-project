<script lang="ts">
  import { lang as t, noticeText as n } from '$lib/language';

  let dialog: HTMLDialogElement;
</script>

<button class="plain" onclick={() => dialog.showModal()}>{n.open}</button>
<dialog bind:this={dialog} aria-labelledby="notice-title">
  <div class="stack">
    <h2 id="notice-title">{n.title}</h2>
    <ul>
      {#each n.points as point}
        <li>{point}</li>
      {/each}
    </ul>
    <div class="actions">
      <button onclick={() => dialog.close()}>{t.close}</button>
    </div>
  </div>
</dialog>

<style>
  ul {
    display: grid;
    gap: 0.75rem;
    list-style: disc;
    padding-inline-start: 1.25rem;
    text-align: start;
  }
</style>

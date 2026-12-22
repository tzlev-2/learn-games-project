<script lang="ts">
  import { learnerExportV1 } from 'learning-platform/privacy';
  import { privacyText as p } from '$lib/language';
  import type { PrivacySummary } from '$lib/privacy';

  let {
    summary: s,
    busy,
    save,
    cleanup
  }: {
    summary: PrivacySummary;
    busy: boolean;
    save: (policy: number | null) => void;
    cleanup: () => void;
  } = $props();
  let limited = $derived(s.retentionDays !== null);
  let days = $derived(s.retentionDays ?? undefined);
  const policy = $derived(limited ? days : null);
  const changed = $derived(policy !== s.retentionDays);
  const valid = $derived(
    !limited || (days != null && learnerExportV1.get('retentionDays').allows(days))
  );
</script>

<section class="panel stack">
  <h3>{p.retention}</h3>
  <p>{p.retentionHelp}</p>
  <form
    class="formline"
    autocomplete="off"
    onsubmit={(e) => {
      e.preventDefault();
      if (valid && changed && !busy && policy !== undefined) save(policy);
    }}
  >
    <label
      >{p.policy}
      <select aria-label={p.policy} disabled={busy} bind:value={limited}>
        <option value={false}>{p.manual}</option>
        <option value={true}>{p.limited}</option>
      </select>
    </label>
    {#if limited}
      <label
        >{p.days}<input
          type="number"
          inputmode="numeric"
          min="1"
          step="1"
          required
          aria-invalid={!valid}
          aria-describedby={!valid ? 'retention-help' : undefined}
          disabled={busy}
          bind:value={days}
        /></label
      >
    {/if}
    <button disabled={busy || !valid || !changed}>{p.save}</button>
  </form>
  {#if !valid}
    <small id="retention-help">{p.invalidDays}</small>
  {:else if changed}
    <small>{p.pendingChanges}</small>
  {:else if s.before !== null}
    <p>{p.cutoff} <bdi>{p.cutoffTime(s.before)}</bdi>. {p.eligible(s.eligible)}</p>
    <button class="danger" disabled={busy || !s.eligible} onclick={cleanup}>{p.cleanup}</button>
  {/if}
</section>

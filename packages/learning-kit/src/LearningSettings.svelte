<script lang="ts">
	import { t } from './language';
	import type { Tracker } from './tracker';
	let { tracker }: { tracker: Tracker } = $props();
	const history = $derived($tracker.history);
	let confirming = $state(false);
	let busy = $state(false);
	async function save(action: Promise<void>) {
		confirming = false;
		busy = true;
		try {
			await action;
		} finally {
			busy = false;
		}
	}
</script>

<p>{t.guide}</p>
{#if history}
	<button type="button" disabled={busy} onclick={() => save(tracker.setTracking(!history?.enabled))}>
		{history.enabled ? t.pause : t.start}
	</button>
	{#if history.enabled && tracker.adaptive}
		<label>
			<input
				type="checkbox"
				checked={history.adaptive ?? false}
				disabled={busy}
				onchange={() => save(tracker.setAdaptive(!history?.adaptive))}
			/>
			{t.adaptive}
		</label>
		<p>{t.explanation}</p>
	{/if}
{/if}
{#if history?.questions.length || history?.events?.length || history?.thresholds || $tracker.failed}
	{#if confirming}
		<p>{t.confirm}</p>
		<button type="button" onclick={() => (confirming = false)}>{t.cancel}</button>
		<button type="button" class="danger" onclick={() => save(tracker.clear())}>{t.yes}</button>
	{:else}
		<button type="button" class="danger" disabled={busy} onclick={() => (confirming = true)}
			>{t.remove}</button
		>
	{/if}
{/if}

<style>
	label {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		font-weight: 700;
		padding: 0.75rem 0;
	}
	input {
		width: 1.3rem;
		height: 1.3rem;
	}
	p {
		margin: 0.75rem 0;
		line-height: 1.5;
	}
	button {
		margin: 0.3rem 0 0.3rem 0.5rem;
		border-radius: 0.7rem;
		padding: 0.6rem 0.9rem;
		font-weight: 700;
		cursor: pointer;
		max-width: 100%;
	}
	button {
		background: #1e40af;
		color: white;
	}
	.danger {
		background: #fff1f2;
		color: #9f1239;
	}
</style>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LearningEvent } from 'learning-core';
	import { t } from './language';
	import type { Tracker } from './tracker';
	let {
		eventDetails,
		tracker,
	}: { eventDetails?: Snippet<[readonly LearningEvent[]]>; tracker: Tracker } = $props();
	const history = $derived($tracker.history);
	import { onMount } from 'svelte';
	import EventReport from './EventReport.svelte';
	import LearningReport from './LearningReport.svelte';
	import LearningSettings from './LearningSettings.svelte';
	const profile = $derived($tracker.profile);
	onMount(() => tracker.connect());
</script>

{#if profile}
	<details
		dir="rtl"
		ontoggle={(event) => {
			if (event.currentTarget.open) void tracker.load();
		}}
	>
		<summary
			>{t.title} · <bdi>{profile.name}</bdi>
			{#if history}<span class={{ active: history.enabled }}
					>{history.enabled ? t.active : t.off}</span
				>{/if}
		</summary>
		{#key profile.id}
			<LearningSettings {tracker} />
			{#if !tracker.usesQuestions}
				<EventReport {eventDetails} {tracker} evaluator={tracker.evaluator} />
			{/if}
			{#if tracker.usesQuestions || history?.questions.length}<LearningReport {tracker} />{/if}
		{/key}
	</details>
	{#if $tracker.failed}<p role="alert">
			{$tracker.failure === 'future'
				? t.future
				: $tracker.failure === 'invalid'
					? t.invalid
					: t.error}
		</p>{/if}
{/if}

<style>
	[role='alert'] {
		color: #9f1239;
	}
	details {
		background: white;
		border: 1px solid #bfdbfe;
		border-radius: 1rem;
		padding: 1rem;
		color: #183358;
		min-width: 0;
	}
	summary {
		font-size: 1.15rem;
		font-weight: 800;
		cursor: pointer;
	}
	span {
		display: inline-block;
		padding: 0.1rem 0.7rem;
		border-radius: 1rem;
		background: #edf2f7;
		font-size: 0.9rem;
	}
	.active {
		background: #dcfce7;
		color: #166534;
	}
</style>

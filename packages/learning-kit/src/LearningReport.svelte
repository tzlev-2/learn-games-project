<script lang="ts">
	import { t } from './language';
	import type { Tracker } from './tracker';
	let { tracker }: { tracker: Tracker } = $props();
	const history = $derived($tracker.history);
	import ProgressChart from './ProgressChart.svelte';
	import MistakesTable from './MistakesTable.svelte';
	import EventReport from './EventReport.svelte';
	import SessionHistory from './SessionHistory.svelte';
	import { reviewQueue } from 'learning-core';
	let selected = $state('');
	const sessions = $derived(new Map(history?.questions.map((q) => [q.session, q.at])));
	const questions = $derived(
		history?.questions.filter((q) => !selected || q.session === selected) ?? [],
	);

	const review = $derived([
		...new Set(reviewQueue(history?.questions ?? []).map((r) => r.target.display)),
	]);

	$effect(() => {
		if (!sessions.has(selected)) selected = '';
	});
</script>

{#if history}
	{#if sessions.size}
		<SessionHistory {sessions} bind:selected />
		{#if tracker.adaptive && !selected && review.length}<p class="review">
				{t.hint} <strong>{review.join(' · ')}</strong>
			</p>{/if}
		{#if tracker.usesQuestions && selected && history.events?.some((e) => e.session === selected)}
			<EventReport {tracker} evaluator={tracker.evaluator} sessionId={selected} />
		{/if}
		<ProgressChart {questions} />
		<p>{t.note}</p>
		<MistakesTable {questions} />
	{:else}
		<p>{t.empty}</p>
	{/if}
{/if}

<style>
	p {
		margin: 0.75rem 0;
		line-height: 1.5;
	}
	.review {
		background: #fef3c7;
		padding: 0.6rem;
		border-radius: 0.6rem;
	}
	strong {
		font-size: 1.6rem;
		line-height: 1.6;
	}
</style>

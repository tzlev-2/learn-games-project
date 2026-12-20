<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LearningEvent } from 'learning-core';
	import { evaluate, type Evaluator } from 'learning-core';
	import type { Tracker } from './tracker';
	import { t } from './language';
	let {
		eventDetails,
		tracker,
		evaluator,
		sessionId,
	}: {
		eventDetails?: Snippet<[readonly LearningEvent[]]>;
		tracker: Tracker;
		evaluator: Evaluator;
		sessionId?: string;
	} = $props();
	let selected = $state('');
	const sessions = $derived(evaluate($tracker.history ?? {}, evaluator).reverse());
	const current = $derived(sessions.find((s) => s.id === (sessionId ?? selected)) ?? sessions[0]);
</script>

{#if current}
	{#if !sessionId}<select aria-label={t.activity} bind:value={selected}>
			{#each sessions as session, i}
				<option value={i === 0 ? '' : session.id}
					>{t.practice}
					{sessions.length - i} · {new Date(session.at).toLocaleString('he-IL')}</option
				>
			{/each}
		</select>{/if}
	{@render eventDetails?.(current.events)}
	<details class="timeline">
		<summary>{current.events.length} {t.events}</summary>
		<ol>
			{#each current.events as event}
				<li>
					<bdi>{new Date(event.at).toLocaleTimeString('he-IL')}</bdi> · {evaluator.describe?.(
						event,
					) ?? event.type}
				</li>
			{/each}
		</ol>
	</details>
	{#if current.partial}<p>{t.partial}</p>{/if}
	{#if current.results.some((r) => r.metric.goal)}<p>{t.goalHint}</p>{/if}
	<div class="metrics">
		{#each current.results as result (result.metric.id)}
			{@const m = result.metric}
			<article>
				<b>{m.label}</b>
				<strong dir="auto">{result.value === undefined ? '—' : result.value + ' ' + m.unit}</strong>
				{#if m.goal}
					<label
						>{m.goal.direction === 'min' ? t.min : t.max}
						<input
							type="number"
							aria-label={t.goal + ' ' + m.label}
							min="0"
							max={m.goal.ceiling}
							step="any"
							value={result.threshold}
							onchange={(e) => {
								const input = e.currentTarget;
								if (input.value && input.validity.valid)
									void tracker.setGoal(m.id, input.valueAsNumber);
								else input.value = String(result.threshold);
							}}
						/>
					</label>
					{#if result.met !== undefined}<small class={{ met: result.met }}
							>{result.met ? t.met : t.below}</small
						>{/if}
				{/if}
			</article>
		{/each}
	</div>
{:else}<p>{t.noEvents}</p>{/if}

<style>
	.timeline {
		margin: 0.65rem 0;
	}
	.timeline summary {
		cursor: pointer;
		font-weight: 700;
	}
	ol {
		max-height: 12rem;
		overflow: auto;
		list-style: decimal;
		padding-inline-start: 2rem;
	}
	select {
		padding: 0.6rem;
		max-width: 100%;
		border: 1px solid #aac2d0;
		border-radius: 0.5rem;
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
		gap: 0.6rem;
	}
	article {
		background: #f0f6fc;
		border-radius: 0.7rem;
		padding: 0.7rem;
		display: grid;
		gap: 0.45rem;
		align-content: start;
	}
	strong {
		font-size: 1.35rem;
	}
	input {
		width: 4.7rem;
		border: 1px solid #97aabd;
		border-radius: 0.45rem;
		padding: 0.3rem;
		background: white;
	}
	small {
		color: #98420b;
		font-weight: bold;
	}
	.met {
		color: #096746;
	}
	p {
		margin: 0.65rem 0;
	}
</style>

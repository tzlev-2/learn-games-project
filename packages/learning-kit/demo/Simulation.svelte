<script lang="ts">
	import { createLearningTracker, LearningPanel } from '../src';
	import { navigation, journey, gingim, gingimSignal } from 'learning-evaluators';
	import { lab, text } from './language';
	let { mode }: { mode: 'navigation' | 'gingim' } = $props();
	const tracker = $derived(
		createLearningTracker({
			gameId: 'demo-' + mode,
			skillId: mode,
			learner: () => ({ id: 'demo', name: text.demo }),
			evaluator: mode === 'navigation' ? navigation : gingim,
		}),
	);
	const signals = [
		gingimSignal('tidy_up', 'makeNewTurn'),
		gingimSignal('touch_go', 'makeNewTurn'),
		gingimSignal('transport', 'playEndLevelAnimation'),
	];
	let session: ReturnType<typeof tracker.startSession> | undefined;
	let status = $state('');
	async function play(index?: number) {
		if (!$tracker.history?.enabled) {
			status = lab.waiting;
			return;
		}
		if (index === undefined) {
			const start = Date.now() - journey[journey.length - 1].offset;
			const ok = await tracker
				.startSession()
				.emitBatch(journey.map((e) => ({ ...e, at: start + e.offset })));
			status = ok ? lab.recorded : lab.fail;
		} else {
			if (!$tracker.history.events?.length) session = undefined;
			session ??= tracker.startSession();
			const ok = await session.emit(signals[index]!);
			status = ok ? lab.recorded : lab.fail;
		}
	}
</script>

<h1>{lab[mode]}</h1>
<p>{mode === 'navigation' ? lab.navGuide : lab.gingimGuide}</p>
<LearningPanel {tracker} />
{#if mode === 'navigation'}
	<ol>
		{#each journey as event, i}
			<li>
				<bdi
					>{Math.floor(event.offset / 60000)}:{String((event.offset / 1000) % 60).padStart(2, '0')}</bdi
				>
				· {lab.route[i]}
				{event.data.cost ?? ''}
			</li>
		{/each}
	</ol>
	<button onclick={() => play()}>{lab.run}</button>
{:else}
	{#each signals as _, i}<button onclick={() => play(i)}>{lab.signals[i]}</button>{/each}
{/if}
<p role="status">{status}</p>

<style>
	button {
		font: inherit;
		cursor: pointer;
		padding: 0.85rem 1rem;
		margin: 0.75rem 0 0 0.6rem;
		color: white;
		background: #13675b;
		border: none;
		border-radius: 0.9rem;
	}
	button:hover {
		background: #174b40;
	}
	li {
		margin: 0.4rem 0;
	}
	bdi {
		font-variant-numeric: tabular-nums;
	}
</style>

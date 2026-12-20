<script lang="ts">
	import { sessionProgress, type Question } from 'learning-core';
	import { t } from './language';
	let { questions }: { questions: readonly Question[] } = $props();
	const points = $derived(sessionProgress(questions).slice(-6));
</script>

{#if points.length}
	<h3>{t.progress}</h3>
	{#each points as point}
		<div>
			<span
				><time>{new Date(point.at).toLocaleString('he-IL')}</time>
				<small
					>{point.context ?? ''}
					{#if point.size}{point.size} {t.cards}{/if}
					{#if point.voice !== undefined}
						· {point.voice ? t.voice : t.silent}{/if}</small
				></span
			>
			<progress aria-label={t.progress} value={point.hits} max={point.total}></progress>
			<bdi dir="ltr">{point.hits} / {point.total}</bdi>
		</div>
	{/each}
{/if}

<style>
	small {
		display: block;
	}
	h3 {
		font-weight: 700;
		margin: 1rem 0 0.4rem;
	}
	div {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: 0.9rem;
		margin: 0.4rem 0;
	}
	progress {
		flex: 1;
		min-width: 2rem;
		width: auto;
		accent-color: #087561;
	}
</style>

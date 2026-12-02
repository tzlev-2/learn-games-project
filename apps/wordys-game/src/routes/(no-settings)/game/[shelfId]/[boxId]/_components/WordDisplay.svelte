<script lang="ts">
	import { settings } from '$lib/stores/settings.svelte';
	import { language } from '$lib/services/language';
	let {
		word,
		currentIndex = 0,
		forceShow = false
	} = $props<{ word: string; currentIndex?: number; forceShow?: boolean }>();
</script>

<div id="wordDisplayContainer" dir="rtl">
	{#if settings.wordDisplayMode === 'word'}
		<div class="whole-word">{word}</div>
	{:else}
		<div class="word-row">
			{#each Array.from(word) as char, index (index)}
				{@const visible =
					settings.wordDisplayMode !== 'hidden' || forceShow || index < currentIndex}
				<span
					class={[
						'cube',
						{
							completed: settings.beginnerMode && index < currentIndex,
							current: settings.highlightCurrentChar && index === currentIndex && visible,
							future: settings.beginnerMode && index > currentIndex
						}
					]}
				>
					{#if visible}
						{#if char === ' '}
							<span class="cube-letter space-symbol" role="img" aria-label={language.game.space}
							></span>
						{:else}
							<span class="cube-letter">{char}</span>
						{/if}
					{:else}<span aria-hidden="true">&nbsp;</span>{/if}
				</span>
			{/each}
		</div>
	{/if}
</div>

<style>
	#wordDisplayContainer {
		inline-size: 100%;
		min-inline-size: 0;
		padding: 0.5rem;
	}
	.word-row {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		align-items: center;
	}
	.cube {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		inline-size: clamp(36px, 6vw, 88px);
		block-size: clamp(54px, 10svh, 110px);
		flex: 0 0 auto;
		background: #fef08a;
		border: 3px solid #f59e0b;
		border-block-end-width: 6px;
		border-radius: 0.75rem;
		color: #0f172a;
		font-weight: 700;
	}
	.cube-letter {
		font-size: clamp(1.75rem, 4vw, 3.5rem);
		line-height: 1;
	}
	.space-symbol {
		inline-size: 0.7em;
		block-size: 0.35em;
		border-inline: 3px solid currentColor;
		border-block-end: 3px solid currentColor;
	}
	.cube.current {
		border-color: #b45309;
		outline: 3px solid #fbbf24;
		outline-offset: 1px;
	}
	.cube.completed {
		background: #86efac;
		border-color: #22c55e;
	}
	.cube.future {
		opacity: 0.3;
		filter: blur(2px);
	}
	.whole-word {
		inline-size: fit-content;
		max-inline-size: 100%;
		margin-inline: auto;
		padding: 0.75rem 1rem;
		border: 4px solid #f59e0b;
		border-radius: 1rem;
		background: #fef08a;
		font-size: clamp(2rem, 5vw, 4rem);
		font-weight: 700;
		overflow-wrap: anywhere;
		text-align: center;
	}
</style>

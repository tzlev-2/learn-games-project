<script lang="ts">
	import { settings } from '$lib/stores/settings.svelte';
	import { language } from '$lib/services/language';
	import { lettersForDisplay } from '$lib/game/assignment';
	import { fitWordLayout } from '$lib/game/word-layout';
	let {
		word,
		vocalized,
		currentIndex = 0,
		forceShow = false
	} = $props<{ word: string; vocalized?: string; currentIndex?: number; forceShow?: boolean }>();
	let width = $state(0);
	let height = $state(0);
	let characters = $derived(lettersForDisplay(word, vocalized));
	let layout = $derived(fitWordLayout(word, width, height));
</script>

<div id="wordDisplayContainer" dir="rtl">
	<div class="word-board" bind:clientWidth={width} bind:clientHeight={height}>
		<div
			class="word-rows"
			style:--cube-size={`${layout.size}px`}
			style:--cube-gap={`${layout.gap}px`}
		>
			{#each layout.rows as row (row.start)}
				{#if settings.wordDisplayMode === 'word'}
					<div class="word-line">
						{layout.rows.length === 1 && vocalized
							? vocalized
							: characters.slice(row.start, row.end).join('')}
					</div>
				{:else}<div class="word-row">
						{#each characters.slice(row.start, row.end) as char, offset (offset)}
							{@const index = row.start + offset}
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
										<span
											class="cube-letter space-symbol"
											role="img"
											aria-label={language.game.space}
										></span>
									{:else}<span class="cube-letter">{char}</span>{/if}
								{:else}<span class="cube-letter" aria-hidden="true">&nbsp;</span>{/if}
							</span>
						{/each}
					</div>{/if}
			{/each}
		</div>
	</div>
</div>

<style>
	#wordDisplayContainer {
		inline-size: 100%;
		block-size: 100%;
		min-inline-size: 0;
		min-block-size: 0;
		padding: 6px;
	}
	.word-board {
		inline-size: 100%;
		block-size: 100%;
		display: grid;
		place-items: center;
	}
	.word-rows {
		display: flex;
		flex-direction: column;
		gap: var(--cube-gap);
		align-items: center;
	}
	.word-row {
		display: flex;
		justify-content: center;
		gap: var(--cube-gap);
		align-items: center;
	}
	.cube {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		inline-size: var(--cube-size);
		block-size: var(--cube-size);
		aspect-ratio: 1;
		flex: 0 0 auto;
		background: #fef08a;
		border: min(3px, calc(var(--cube-size) * 0.035)) solid #f59e0b;
		border-block-end-width: min(6px, calc(var(--cube-size) * 0.065));
		border-radius: calc(var(--cube-size) * 0.11);
		color: #0f172a;
		font-weight: 700;
	}
	.cube-letter {
		font-size: calc(var(--cube-size) * 0.62);
		line-height: 1;
	}
	.space-symbol {
		inline-size: 0.7em;
		block-size: 0.35em;
		border-inline: 0.06em solid currentColor;
		border-block-end: 0.06em solid currentColor;
	}
	.current {
		outline: 3px solid #a16207;
		outline-offset: 1px;
	}
	.completed {
		background: #dcfce7;
		border-color: #22c55e;
	}
	.future {
		opacity: 0.3;
		filter: blur(2px);
	}
	.word-line {
		block-size: var(--cube-size);
		font-size: calc(var(--cube-size) * 0.72);
		line-height: var(--cube-size);
		white-space: pre;
		color: #0f172a;
		font-weight: 700;
	}
</style>

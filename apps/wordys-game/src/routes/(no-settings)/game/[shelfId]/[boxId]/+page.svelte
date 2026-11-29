<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import GameContainer from './_components/GameContainer.svelte';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import type { Card } from '$lib/types';
	import { IconButton, XIcon } from 'learn-booster-kit';
	import { language } from '$lib/services/language';

	let { shelfId, boxId } = $derived(page.params);

	// Get query params for specific card selection
	// Expect ?cards=id1,id2,id3...
	// If empty/missing, use all cards in box
	let selectedCardsIds = $derived(page.url.searchParams.get('cards')?.split(',') ?? null);

	// Derived State: Resolve Shelf, Box, and Cards
	let shelf = $derived(shelvesStore.shelves.find((s) => s.id === shelfId));
	let box = $derived(shelf?.boxes.find((b) => b.id === boxId));

	let gameCards = $derived.by(() => {
		if (!box) return [];
		if (selectedCardsIds) {
			// Filter only selected
			return box.cards.filter((c) => selectedCardsIds.includes(c.id));
		}
		// Default: All cards
		return box.cards;
	});

	function handleExit() {
		// Navigate back to the card selection view
		goto(`${base}/select/${shelfId}/${boxId}`);
	}
</script>

{#if !shelf || !box}
	<div class="h-screen w-full flex items-center justify-center bg-orange-50 text-slate-500">
		<div class="text-center">
			<p class="text-xl font-bold mb-2">{language.gameError}</p>
			<p>{language.gameNotFound}</p>
			<button
				onclick={handleExit}
				class="mt-4 px-4 py-2 bg-slate-200 rounded-lg hover:bg-slate-300 transition-colors"
			>
				{language.backToHome}
			</button>
		</div>
	</div>
{:else if gameCards.length === 0}
	<div class="h-screen w-full flex items-center justify-center bg-orange-50 text-slate-500">
		<div class="text-center">
			<p class="text-xl font-bold mb-2">{language.noCards}</p>
			<p>{language.noSelectedCards}</p>
			<button
				onclick={handleExit}
				class="mt-4 px-4 py-2 bg-slate-200 rounded-lg hover:bg-slate-300 transition-colors"
			>
				{language.backToHome}
			</button>
		</div>
	</div>
{:else}
	<!-- Use key to force re-render if URL params change significantly -->
	{#key `${shelfId}-${boxId}-${selectedCardsIds?.join('-')}`}
		<GameContainer cards={gameCards} onExit={handleExit} />

		<!-- Exit button overlay (redundant if GameContainer has one, but good for safety) -->
		<div class="absolute top-4 right-4 z-50">
			<IconButton label={language.exitLabel} onclick={handleExit} class="wd-exit-btn">
				{#snippet icon()}<XIcon size={20} />{/snippet}
			</IconButton>
		</div>
	{/key}
{/if}

<style>
	/* כפתור יציאה: עיגול לבן-שקוף עם צל קטן, כמו במקור */
	:global(.wd-exit-btn) {
		background-color: rgb(255 255 255 / 0.5);
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		color: #334155;
	}
	:global(.wd-exit-btn:hover) {
		background-color: #ffffff;
	}
</style>

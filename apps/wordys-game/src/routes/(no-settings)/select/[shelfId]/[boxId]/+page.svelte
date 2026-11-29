<script lang="ts">
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { Button, ArrowRightIcon, PlayIcon } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	import { browser } from '$app/environment';
	import type { Card } from '$lib/types';
	import { getCardImage } from '$lib/services/assets';

	const shelfId = $derived(page.params.shelfId);
	const boxId = $derived(page.params.boxId);

	// Derived state to find the current shelf and box
	const shelf = $derived(shelvesStore.shelves.find((s) => s.id === shelfId));
	const box = $derived(shelf?.boxes.find((b) => b.id === boxId));

	// Local state for selected cards
	let selectedCards = $state<Card[]>([]);

	// Track the last loaded box ID to prevent re-initialization when clearing selection
	let lastBoxId = $state('');

	// Initialize selected cards when a new box is loaded
	$effect(() => {
		if (box && box.id !== lastBoxId) {
			lastBoxId = box.id;
			if (browser) {
				const storageKey = `wordys_selection_${shelfId}_${boxId}`;
				const stored = localStorage.getItem(storageKey);
				if (stored) {
					try {
						const savedIds = JSON.parse(stored);
						// Filter box cards to match saved IDs, handling potential stale IDs
						selectedCards = box.cards.filter((c) => savedIds.includes(c.id));
					} catch (e) {
						console.error('Failed to parse saved selection', e);
						selectedCards = [...box.cards];
					}
				} else {
					// Default to all selected if no save found
					selectedCards = [...box.cards];
				}
			} else {
				selectedCards = [...box.cards];
			}
		}
	});

	// Save selection to local storage whenever it changes
	$effect(() => {
		if (browser && box && lastBoxId === box.id) {
			const storageKey = `wordys_selection_${shelfId}_${boxId}`;
			const cardIds = selectedCards.map((c) => c.id);
			localStorage.setItem(storageKey, JSON.stringify(cardIds));
		}
	});

	function toggleCard(card: Card) {
		if (selectedCards.find((c) => c.id === card.id)) {
			selectedCards = selectedCards.filter((c) => c.id !== card.id);
		} else {
			selectedCards = [...selectedCards, card];
		}
	}

	function startGame() {
		if (selectedCards.length > 0 && shelf && box) {
			// Check if all cards in box are selected
			const allSelected = selectedCards.length === box.cards.length;

			if (allSelected) {
				goto(`${base}/game/${shelf.id}/${box.id}`);
			} else {
				const cardIds = selectedCards.map((c) => c.id).join(',');
				goto(`${base}/game/${shelf.id}/${box.id}?cards=${cardIds}`);
			}
		}
	}
</script>

<div class="max-w-6xl mx-auto p-6" in:fade>
	<div class="flex items-center justify-between mb-8">
		<div class="flex items-center gap-4">
			<Button variant="ghost" size="sm" onclick={() => goto(`${base}/select/${shelfId}`)} class="wd-back-btn">
				<span class="wd-inline-label"><span class="wd-ui-icon"><ArrowRightIcon size="1em" /></span>{language.backLabel}</span>
			</Button>
			<div class="flex flex-col">
				<h1 class="text-3xl font-bold text-slate-800">
					{language.boxLabel} {box?.name ?? language.loading}
				</h1>
				<span class="text-sm text-slate-500">{language.shelfLabel} {shelf?.name}</span>
			</div>
		</div>
	</div>

	{#if !box}
		<div class="text-center py-20 text-red-500">
			<p class="text-xl">{language.boxNotFound}</p>
			<button onclick={() => goto(`${base}/select/${shelfId}`)} class="text-blue-500 underline mt-4"
				>{language.backToShelf}</button
			>
		</div>
	{:else}
		<div class="flex flex-col gap-8">
			<div class="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm">
				<div class="flex gap-4">
					<button
						onclick={() => (selectedCards = [...box.cards])}
						class="text-sm font-bold text-blue-600 hover:bg-blue-50 px-3 py-1 rounded transition-colors"
					>
						{language.selectAll}
					</button>
					<button
						onclick={() => (selectedCards = [])}
						class="text-sm font-bold text-slate-500 hover:bg-slate-50 px-3 py-1 rounded transition-colors"
					>
						{language.clearSelection}
					</button>
					<span class="text-slate-400 border-r pr-4 mr-2">
						{language.selectedCount(selectedCards.length)}
					</span>
				</div>
				<Button
					onclick={startGame}
					disabled={selectedCards.length === 0}
					class="wd-btn-green wd-start-game-btn"
				>
					<span class="wd-inline-label wd-start-game-label">{language.startGameButton}&nbsp;<span class="wd-ui-icon wd-play-icon"><PlayIcon size=".77em" /></span></span>
				</Button>
			</div>

			<div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
				{#each box.cards as card (card.id)}
					<button
						onclick={() => toggleCard(card)}
						class="relative aspect-square bg-white rounded-2xl shadow-sm overflow-hidden transition-all border-4 group"
						class:border-green-500={selectedCards.find((c) => c.id === card.id)}
						class:border-transparent={!selectedCards.find((c) => c.id === card.id)}
						class:scale-95={!selectedCards.find((c) => c.id === card.id)}
						class:opacity-75={!selectedCards.find((c) => c.id === card.id)}
					>
						<img
							src={getCardImage(card)}
							alt={card.word}
							class="w-full h-full object-cover object-top"
						/>

						<div
							class="absolute inset-x-0 bottom-0 pt-8 pb-2 px-2 bg-linear-to-t from-black/80 via-black/50 to-transparent text-white font-semibold text-xl text-center"
						>
							{card.word}
						</div>

						{#if selectedCards.find((c) => c.id === card.id)}
							<div
								class="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1 shadow-md z-10"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="14"
									height="14"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="3"
									stroke-linecap="round"
									stroke-linejoin="round"
								>
									<polyline points="20 6 9 17 4 12"></polyline>
								</svg>
							</div>
						{/if}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.wd-start-game-label {
		gap: 0;
	}
	.wd-play-icon {
		width: 0.77em;
	}
</style>

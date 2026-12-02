<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { page } from '$app/state';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { contentLanguage as text } from '$lib/services/language';
	import { getBoxCoverCard } from '$lib/utils/image-helpers';
	import CardImage from '$lib/components/CardImage.svelte';
	const shelfId = $derived(page.params.shelfId ?? '');
	const shelf = $derived(shelvesStore.shelves.find((shelf) => shelf.id === shelfId));
</script>

<div class="mx-auto w-full min-w-0 max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<a href={appPath('/select')} class="min-h-12 rounded-lg bg-white p-3 text-slate-600"
			>{text.back}</a
		>
		<h1 class="min-w-0 wrap-anywhere text-3xl font-bold text-slate-800">
			{shelf ? `${text.shelf}: ${shelf.name}` : text.shelfMissing}
		</h1>
	</div>
	{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
			{text.contentRecovery}
		</p>{/if}
	{#if shelf}
		{#if shelf.boxes.length === 0}<p class="py-12 text-center text-slate-500">
				{text.noBoxes}
			</p>{/if}
		<div class="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
			{#each shelf.boxes as box (box.id)}
				<a
					href={appPath(`/select/${encodeURIComponent(shelfId)}/${encodeURIComponent(box.id)}`)}
					class="flex min-w-0 flex-col overflow-hidden rounded-3xl border-b-8 bg-white shadow-sm transition-shadow hover:shadow-lg"
					style:border-color={box.color || '#e2e8f0'}
				>
					<div class="h-32"><CardImage card={getBoxCoverCard(box)} /></div>
					<div class="min-w-0 space-y-1 p-5">
						<h2 class="wrap-anywhere text-2xl font-bold text-slate-800">{box.name}</h2>
						<p class="text-slate-500">{box.cards.length} {text.cards}</p>
					</div>
				</a>
			{/each}
		</div>
	{/if}
</div>

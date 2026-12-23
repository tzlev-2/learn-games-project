<script lang="ts">
	import { device } from '$lib/services/device.svelte';
	import DevicePanel from './_components/DevicePanel.svelte';
	import { appPath } from '$lib/navigation/app-path';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { contentLanguage as text } from '$lib/services/language';
	import { getShelfCoverCard } from '$lib/utils/image-helpers';
	import CardImage from '$lib/components/CardImage.svelte';

	// במכשיר מחובר מוצגים המדפים המוכנים שהמורה לא הסתיר, ולא העריכה המקומית.
	const shelves = $derived(device.connected ? device.shelves : shelvesStore.shelves);
</script>

<div class="mx-auto w-full min-w-0 max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
	<DevicePanel />
	{#if !device.connected}
		<h1 class="text-3xl font-bold text-slate-800">{text.chooseShelf}</h1>
		{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
				{text.contentRecovery}
			</p>{/if}
		{#if shelves.length === 0}<p class="py-12 text-center text-slate-500">
				{text.noShelves}
			</p>{/if}
	{/if}
	<div class="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
		{#each shelves as shelf (shelf.id)}
			<a
				href={appPath(`/select/${encodeURIComponent(shelf.id)}`)}
				class="flex min-w-0 flex-col overflow-hidden rounded-3xl border-b-8 bg-white shadow-sm transition-shadow hover:shadow-lg"
				style:border-color={shelf.color || '#e2e8f0'}
			>
				<div class="h-40"><CardImage card={getShelfCoverCard(shelf)} /></div>
				<div class="min-w-0 space-y-1 p-5">
					<h2 class="wrap-anywhere text-2xl font-bold text-slate-800">{shelf.name}</h2>
					<p class="text-slate-500">{shelf.boxes.length} {text.boxes}</p>
				</div>
			</a>
		{/each}
	</div>
</div>

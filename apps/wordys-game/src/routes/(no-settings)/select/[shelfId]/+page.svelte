<script lang="ts">
	import { defaultId } from 'learning-platform/defaults';
	import { appPath } from '$lib/navigation/app-path';
	import { page } from '$app/state';
	import { device } from '$lib/services/device.svelte';
	import { createPracticeStart } from '$lib/services/practice-start.svelte';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { studentShelves } from '$lib/services/student-shelves';
	import { contentLanguage as text, deviceText, language } from '$lib/services/language';
	import { getBoxCoverCard } from '$lib/utils/image-helpers';
	import CardImage from '$lib/components/CardImage.svelte';
	import type { Box } from '$lib/types';
	const shelfId = $derived(page.params.shelfId ?? '');
	const shelves = $derived(studentShelves());
	const shelf = $derived(shelves?.find((shelf) => shelf.id === shelfId));
	const practice = createPracticeStart(() => `/select/${encodeURIComponent(shelfId)}`);
	const tile =
		'flex min-w-0 flex-col overflow-hidden rounded-3xl border-b-8 bg-white text-start shadow-sm transition-shadow hover:shadow-lg';
</script>

{#snippet summary(box: Box, opening = false)}
	<div class="h-32 w-full"><CardImage card={getBoxCoverCard(box)} /></div>
	<div class="min-w-0 space-y-1 p-5">
		<h2 class="wrap-anywhere text-2xl font-bold text-slate-800">{box.name}</h2>
		<p class="text-slate-500">
			{#if opening}{deviceText.opening}{:else}{box.cards.length} {text.cards}{/if}
		</p>
	</div>
{/snippet}

<div class="mx-auto w-full min-w-0 max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<a href={appPath('/select')} class="min-h-12 rounded-lg bg-white p-3 text-slate-600"
			>{text.back}</a
		>
		<h1 class="min-w-0 wrap-anywhere text-3xl font-bold text-slate-800">
			{#if shelf}{text.shelf}: {shelf.name}{:else if shelves}{text.shelfMissing}{/if}
		</h1>
	</div>
	{#if !device.connected && shelvesStore.error}<p
			role="alert"
			class="rounded-lg bg-red-50 p-3 text-red-700"
		>
			{text.contentRecovery}
		</p>{/if}
	{#if practice.failed}<p role="alert">{language.game.navigationFailed}</p>{/if}
	{#if shelf}
		{#if shelf.boxes.length === 0}<p class="py-12 text-center text-slate-500">
				{text.noBoxes}
			</p>{/if}
		<div class="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
			{#each shelf.boxes as box (box.id)}
				{#if device.connected}
					<!-- אוסף מוכן נפתח בלחיצה אחת, כמו אוסף שהמורה הקצה. -->
					<button
						class="{tile} disabled:opacity-65"
						style:border-color={box.color || '#e2e8f0'}
						disabled={!!practice.starting}
						onclick={() => practice.start(defaultId(box.id))}
						data-default={box.id}
					>
						{@render summary(box, practice.starting === defaultId(box.id))}
					</button>
				{:else}
					<a
						href={appPath(`/select/${encodeURIComponent(shelfId)}/${encodeURIComponent(box.id)}`)}
						class={tile}
						style:border-color={box.color || '#e2e8f0'}
					>
						{@render summary(box)}
					</a>
				{/if}
			{/each}
		</div>
	{/if}
</div>

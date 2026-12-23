<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { page } from '$app/state';
	import { afterNavigate, goto } from '$app/navigation';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { decodeSelection } from '$lib/content/selection';
	import { loadSelection, saveSelection } from '$lib/content/selection-storage';
	import { isCardImageReady } from '$lib/services/assets';
	import { device } from '$lib/services/device.svelte';
	import { contentLanguage as text, language } from '$lib/services/language';
	import CardImage from '$lib/components/CardImage.svelte';
	const shelfId = $derived(page.params.shelfId ?? '');
	const boxId = $derived(page.params.boxId ?? '');
	const key = $derived(`wordys_selection_${shelfId}_${boxId}`);
	const shelf = $derived(shelvesStore.shelves.find((shelf) => shelf.id === shelfId));
	const box = $derived(shelf?.boxes.find((box) => box.id === boxId));
	let selectedIds = $state<string[]>([]);
	let raw = $state<string | null>(null);
	let loadedKey = $state('');
	let error = $state('');
	let missing = $state(false);
	const selected = $derived(box?.cards.filter((card) => selectedIds.includes(card.id)) ?? []);
	const ready = $derived(selected.filter(isCardImageReady));
	afterNavigate(() => {
		const currentBox = box;
		const storageKey = key;
		if (!currentBox || loadedKey === storageKey) return;
		loadedKey = storageKey;
		const stored = loadSelection(() => localStorage, storageKey);
		if (stored.isErr()) {
			selectedIds = [];
			error = text.selectionInvalid;
			return;
		}
		raw = stored.value;
		const decoded = decodeSelection(stored.value, currentBox);
		if (decoded.isErr()) {
			selectedIds = [];
			error = text.selectionInvalid;
			return;
		}
		selectedIds = [...decoded.value.ids, ...decoded.value.missingIds];
		missing = decoded.value.missingIds.length > 0;
		error = '';
	});
	// במכשיר מחובר בוחרים אוסף שלם. מי שחיבר מההגדרות וחזר לכאן עובר למסך של התלמיד.
	$effect(() => {
		if (device.connected) void goto(appPath('/select'), { replaceState: true });
	});
	function choose(ids: string[]) {
		if (!box || loadedKey !== key) return;
		const result = saveSelection(() => localStorage, key, ids, raw);
		if (result.isErr()) {
			error = result.error.kind === 'conflict' ? text.conflict : text.selectionWriteFailed;
			return;
		}
		raw = result.value;
		selectedIds = ids;
		error = '';
		missing = ids.some((id) => !box.cards.some((card) => card.id === id));
	}
	function toggle(id: string) {
		choose(
			selectedIds.includes(id)
				? selectedIds.filter((selected) => selected !== id)
				: [...selectedIds, id]
		);
	}
	async function startGame() {
		if (!box || !shelf || ready.length === 0 || shelvesStore.error) return;
		const query = new URLSearchParams({ cards: selected.map((card) => card.id).join(',') });
		try {
			await goto(
				appPath(`/game/${encodeURIComponent(shelfId)}/${encodeURIComponent(boxId)}?${query}`)
			);
		} catch {
			error = text.navigationFailed;
		}
	}
</script>

<div class="mx-auto w-full min-w-0 max-w-6xl space-y-6 p-4 sm:p-6" dir="rtl">
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<a
			href={appPath(shelf ? `/select/${encodeURIComponent(shelfId)}` : '/select')}
			class="min-h-12 rounded-lg bg-white p-3 text-slate-600">{text.back}</a
		>
		<h1 class="min-w-0 wrap-anywhere text-3xl font-bold text-slate-800">
			{box ? `${text.box}: ${box.name}` : text.boxMissing}
		</h1>
	</div>
	{#if shelf}<p class="wrap-anywhere text-slate-600">{text.shelf}: {shelf.name}</p>{/if}
	{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
			{text.contentRecovery}
		</p>{/if}
	{#if error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">{error}</p>{/if}
	{#if missing}<p role="status" class="text-amber-800">{text.selectionMissing}</p>{/if}
	{#if box}
		<div
			class="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm"
		>
			<div class="selection-tools flex flex-wrap items-center gap-2 text-sm">
				<button
					onclick={() => box && choose(box.cards.map((card) => card.id))}
					disabled={loadedKey !== key}
					class="rounded px-3 py-1 text-sm font-bold text-blue-700">{text.selectAll}</button
				>
				<button
					onclick={() => choose([])}
					disabled={loadedKey !== key}
					class="rounded px-3 py-1 text-sm font-bold text-slate-600">{text.clearSelection}</button
				>
				<span>{text.selected}: {selected.length} · {text.readyForPractice}: {ready.length}</span>
			</div>
			<button
				onclick={startGame}
				disabled={ready.length === 0 || shelvesStore.error !== null}
				class="rounded-xl bg-green-600 px-5 py-2 text-lg font-bold text-white disabled:opacity-50"
				>{language.startGameButton}</button
			>
		</div>
		{#if selected.length > ready.length}<p class="text-slate-700" role="status">
				{text.unavailableSelected}
			</p>{/if}
		{#if selected.length > 0 && ready.length === 0}<p class="text-amber-800" role="status">
				{text.noReadySelection}
			</p>{/if}
		{#if box.cards.length === 0}<p class="py-8 text-center text-slate-500">{text.noCards}</p>{/if}
		<div class="grid min-w-0 grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
			{#each box.cards as card (card.id)}
				<button
					onclick={() => toggle(card.id)}
					disabled={loadedKey !== key}
					aria-pressed={selectedIds.includes(card.id)}
					class={[
						'flex min-w-0 flex-col overflow-hidden rounded-2xl border-4 bg-white text-center shadow-sm',
						selectedIds.includes(card.id) ? 'border-green-500' : 'border-transparent'
					]}
				>
					<div class="aspect-square w-full"><CardImage {card} /></div>
					<span class="w-full wrap-anywhere p-2 text-lg font-semibold text-slate-800"
						>{card.word}</span
					>
				</button>
			{/each}
		</div>
	{/if}
</div>

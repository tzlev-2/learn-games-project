<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { PencilIcon, TrashIcon, StarIcon } from 'learn-booster-kit';
	import { page } from '$app/state';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { cardEditor } from '$lib/services/card-editor';
	import { contentLanguage as text, contentErrorMessage } from '$lib/services/language';
	import CardImage from '$lib/components/CardImage.svelte';
	import CardEditor from './_components/CardEditor.svelte';
	const shelfId = $derived(page.params.shelfId ?? '');
	const boxId = $derived(page.params.boxId ?? '');
	const shelf = $derived(shelvesStore.shelves.find((shelf) => shelf.id === shelfId));
	const box = $derived(shelf?.boxes.find((box) => box.id === boxId));
	let editingId = $state<string | null>(null);
	let editorGeneration = $state(0);
	let error = $state('');
	let pending = $state(false);
	const blocked = $derived(pending || shelvesStore.error !== null);
	function href(path: string) {
		const query = new URLSearchParams();
		const target = page.url.searchParams.get('returnUrl');
		if (target !== null) query.set('returnUrl', target);
		return appPath(path + (query.size ? `?${query}` : ''));
	}
	function reset() {
		editingId = null;
		editorGeneration += 1;
	}
	function startEdit(id: string) {
		if (!blocked) {
			editingId = id;
			editorGeneration += 1;
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}
	function toggleCover(cardId: string) {
		if (blocked || !box) return;
		const result = shelvesStore.updateBox(
			shelfId,
			boxId,
			box.name,
			undefined,
			box.coverCardId === cardId ? '' : cardId
		);
		error = result.isErr() ? contentErrorMessage(result.error) : '';
	}
	async function remove(cardId: string) {
		if (blocked || !confirm(text.confirmCard)) return;
		pending = true;
		const result = await cardEditor.deleteContent({
			kind: 'delete-card',
			shelfId,
			boxId,
			cardId,
			expectedRevision: shelvesStore.revision
		});
		pending = false;
		if (result.isErr()) {
			error =
				contentErrorMessage(result.error) +
				(result.error.kind === 'compensation' ? ` (${result.error.ids.join(', ')})` : '');
			return;
		}
		error = '';
		if (editingId === cardId) reset();
	}
</script>

<div class="min-w-0 space-y-4" dir="rtl">
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<a
			href={href(`/admin/shelves/${encodeURIComponent(shelfId)}`)}
			class="rounded-lg bg-white px-3 py-2 text-sm text-slate-600">{text.back}</a
		>
		<h2 class="min-w-0 wrap-anywhere text-2xl font-bold text-slate-700">
			{box ? `${text.boxCards}: ${box.name}` : text.boxMissing}
		</h2>
	</div>
	{#if shelf}<p class="wrap-anywhere text-slate-600">{text.shelf}: {shelf.name}</p>{/if}
	{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
			{text.contentRecovery}
		</p>{/if}
	{#if error}<p role="alert" class="wrap-anywhere text-red-700">{error}</p>{/if}
	{#if box}
		{#key `${shelfId}/${boxId}/${editorGeneration}`}
			<CardEditor
				{shelfId}
				{boxId}
				card={box.cards.find((card) => card.id === editingId) ?? null}
				ondone={reset}
			/>
		{/key}
		<div class="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
			<h3 class="mb-4 text-lg font-semibold text-slate-700">
				{text.cardList} ({box.cards.length})
			</h3>
			{#if box.cards.length === 0}<p class="py-8 text-center text-slate-500">{text.noCards}</p>{/if}
			<div class="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
				{#each box.cards as card (card.id)}
					<article
						class={[
							'min-w-0 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-2',
							{ 'ring-2': editingId === card.id || box.coverCardId === card.id }
						]}
					>
						<div class="h-24 overflow-hidden rounded-lg"><CardImage {card} /></div>
						<h4 class="wrap-anywhere text-center text-lg font-bold text-slate-800">{card.word}</h4>
						<div class="flex flex-wrap justify-center gap-1">
							<button
								onclick={() => toggleCover(card.id)}
								disabled={blocked}
								title={box.coverCardId === card.id ? text.unsetBoxCover : text.setBoxCover}
								aria-label={box.coverCardId === card.id ? text.unsetBoxCover : text.setBoxCover}
								aria-pressed={box.coverCardId === card.id}
								class="rounded p-1.5 text-sm bg-white"><StarIcon size={18} /></button
							>
							<button
								onclick={() => startEdit(card.id)}
								disabled={blocked}
								title={text.editCard}
								aria-label={text.editCard}
								class="rounded p-1.5 text-sm bg-white text-blue-700"
								><PencilIcon size={18} /></button
							>
							<button
								onclick={() => remove(card.id)}
								disabled={blocked}
								title={text.deleteCard}
								aria-label={text.deleteCard}
								class="rounded p-1.5 text-sm bg-white text-red-700"><TrashIcon size={18} /></button
							>
						</div>
					</article>
				{/each}
			</div>
		</div>
	{/if}
</div>

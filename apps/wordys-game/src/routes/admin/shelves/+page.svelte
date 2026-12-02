<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { PencilIcon, TrashIcon } from 'learn-booster-kit';
	import { page } from '$app/state';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { cardEditor } from '$lib/services/card-editor';
	import { contentLanguage as text, contentErrorMessage } from '$lib/services/language';
	import { getShelfCoverCard } from '$lib/utils/image-helpers';
	import CardImage from '$lib/components/CardImage.svelte';
	import type { Shelf } from '$lib/types';
	let newShelfName = $state('');
	let editing = $state<string | null>(null);
	let editName = $state('');
	let editColor = $state('');
	let error = $state('');
	let pending = $state(false);
	const blocked = $derived(pending || shelvesStore.error !== null);
	function href(path: string) {
		const query = new URLSearchParams();
		const target = page.url.searchParams.get('returnUrl');
		if (target !== null) query.set('returnUrl', target);
		return appPath(path + (query.size ? `?${query}` : ''));
	}
	function addShelf() {
		if (blocked) return;
		const result = shelvesStore.addShelf(newShelfName);
		if (result.isErr()) {
			error = contentErrorMessage(result.error);
			return;
		}
		newShelfName = '';
		error = '';
	}
	function startEdit(shelf: Shelf) {
		editing = shelf.id;
		editName = shelf.name;
		editColor = shelf.color || '#FDBA74';
	}
	function saveEdit(id: string) {
		if (blocked) return;
		const result = shelvesStore.updateShelf(id, editName, editColor);
		if (result.isErr()) {
			error = contentErrorMessage(result.error);
			return;
		}
		editing = null;
		error = '';
	}
	async function remove(id: string) {
		if (blocked || !confirm(text.confirmShelf)) return;
		pending = true;
		const result = await cardEditor.deleteContent({
			kind: 'delete-shelf',
			shelfId: id,
			expectedRevision: shelvesStore.revision
		});
		pending = false;
		error = result.isErr()
			? contentErrorMessage(result.error) +
				(result.error.kind === 'compensation' ? ` (${result.error.ids.join(', ')})` : '')
			: '';
	}
</script>

<div class="min-w-0 space-y-4" dir="rtl">
	<h2 class="text-2xl font-bold text-slate-700">{text.manageShelves}</h2>
	{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
			{text.contentRecovery}
		</p>{/if}
	{#if error}<p role="alert" class="wrap-anywhere text-red-700">{error}</p>{/if}
	<form
		onsubmit={(event) => {
			event.preventDefault();
			addShelf();
		}}
		class="flex min-w-0 flex-wrap gap-2"
	>
		<input
			type="text"
			bind:value={newShelfName}
			aria-label={text.newShelf}
			placeholder={text.newShelf}
			disabled={blocked}
			class="min-w-0 grow basis-44 rounded-lg border border-slate-300 px-4 py-2"
		/>
		<button
			disabled={blocked || !newShelfName.trim()}
			class="rounded-lg bg-orange-500 px-4 py-2 font-medium text-white disabled:opacity-50"
			>{text.addShelf}</button
		>
	</form>
	{#if shelvesStore.shelves.length === 0}<p
			class="rounded-xl bg-white p-8 text-center text-slate-500"
		>
			{text.noShelves}
		</p>{/if}
	<div class="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
		{#each shelvesStore.shelves as shelf (shelf.id)}
			<article
				class="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
				style:border-block-start="8px solid {shelf.color || '#ccc'}"
			>
				<div class="h-32"><CardImage card={getShelfCoverCard(shelf)} /></div>
				<div class="min-w-0 flex-1 space-y-2 p-4">
					{#if editing === shelf.id}
						<label class="block"
							>{text.name}<input
								bind:value={editName}
								disabled={blocked}
								class="w-full min-w-0 rounded border px-2 py-1"
							/></label
						>
						<label class="flex items-center gap-2"
							>{text.color}<input
								type="color"
								bind:value={editColor}
								disabled={blocked}
								class="h-8 w-16"
							/></label
						>
						<div class="flex flex-wrap gap-2">
							<button
								onclick={() => saveEdit(shelf.id)}
								disabled={blocked || !editName.trim()}
								class="rounded bg-green-50 px-2 py-1 text-sm text-green-700">{text.save}</button
							><button
								onclick={() => (editing = null)}
								disabled={pending}
								class="rounded bg-slate-100 px-2 py-1 text-sm">{text.cancel}</button
							>
						</div>
					{:else}
						<h3 class="wrap-anywhere text-xl font-bold text-slate-800">{shelf.name}</h3>
						<div class="flex flex-wrap gap-2">
							<button
								onclick={() => startEdit(shelf)}
								disabled={blocked}
								title={text.edit}
								aria-label={text.edit}
								class="rounded p-1.5 text-sm bg-slate-50"><PencilIcon size={18} /></button
							><button
								onclick={() => remove(shelf.id)}
								disabled={blocked}
								title={text.deleteShelf}
								aria-label={text.deleteShelf}
								class="rounded p-1.5 text-sm bg-slate-50"><TrashIcon size={18} /></button
							>
						</div>
					{/if}
					<p class="text-sm text-slate-500">{shelf.boxes.length} {text.boxes}</p>
					{#if shelf.coverBoxId}<p class="text-sm text-orange-700">{text.cover}</p>{/if}
				</div>
				<a
					href={href(`/admin/shelves/${encodeURIComponent(shelf.id)}`)}
					class="bg-slate-50 px-3 py-2 text-sm text-center text-slate-700">{text.openShelf}</a
				>
			</article>
		{/each}
	</div>
</div>

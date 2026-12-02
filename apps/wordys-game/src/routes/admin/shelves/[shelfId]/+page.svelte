<script lang="ts">
	import { appPath } from '$lib/navigation/app-path';
	import { PencilIcon, TrashIcon, StarIcon } from 'learn-booster-kit';
	import { page } from '$app/state';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { cardEditor } from '$lib/services/card-editor';
	import { contentLanguage as text, contentErrorMessage } from '$lib/services/language';
	import { getBoxCoverCard } from '$lib/utils/image-helpers';
	import CardImage from '$lib/components/CardImage.svelte';
	import type { Box } from '$lib/types';
	const shelfId = $derived(page.params.shelfId ?? '');
	const shelf = $derived(shelvesStore.shelves.find((shelf) => shelf.id === shelfId));
	let newBoxName = $state('');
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
	function addBox() {
		if (blocked) return;
		const result = shelvesStore.addBox(shelfId, newBoxName);
		if (result.isErr()) {
			error = contentErrorMessage(result.error);
			return;
		}
		newBoxName = '';
		error = '';
	}
	function startEdit(box: Box) {
		editing = box.id;
		editName = box.name;
		editColor = box.color || '#FDBA74';
	}
	function saveEdit(boxId: string) {
		if (blocked) return;
		const result = shelvesStore.updateBox(shelfId, boxId, editName, editColor);
		if (result.isErr()) {
			error = contentErrorMessage(result.error);
			return;
		}
		editing = null;
		error = '';
	}
	function toggleCover(boxId: string) {
		if (blocked || !shelf) return;
		const result = shelvesStore.updateShelf(
			shelfId,
			shelf.name,
			undefined,
			shelf.coverBoxId === boxId ? '' : boxId
		);
		error = result.isErr() ? contentErrorMessage(result.error) : '';
	}
	async function remove(boxId: string) {
		if (blocked || !confirm(text.confirmBox)) return;
		pending = true;
		const result = await cardEditor.deleteContent({
			kind: 'delete-box',
			shelfId,
			boxId,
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
	<div class="flex min-w-0 flex-wrap items-center gap-4">
		<a href={href('/admin/shelves')} class="rounded-lg bg-white px-3 py-2 text-sm text-slate-600"
			>{text.back}</a
		>
		<h2 class="min-w-0 wrap-anywhere text-2xl font-bold text-slate-700">
			{shelf ? `${text.shelfBoxes}: ${shelf.name}` : text.shelfMissing}
		</h2>
	</div>
	{#if shelvesStore.error}<p role="alert" class="rounded-lg bg-red-50 p-3 text-red-700">
			{text.contentRecovery}
		</p>{/if}
	{#if error}<p role="alert" class="wrap-anywhere text-red-700">{error}</p>{/if}
	{#if shelf}
		<form
			onsubmit={(event) => {
				event.preventDefault();
				addBox();
			}}
			class="flex min-w-0 flex-wrap gap-2"
		>
			<input
				type="text"
				bind:value={newBoxName}
				aria-label={text.newBox}
				placeholder={text.newBox}
				disabled={blocked}
				class="min-w-0 grow basis-44 rounded-lg border border-slate-300 px-4 py-2"
			/>
			<button
				disabled={blocked || !newBoxName.trim()}
				class="rounded-lg bg-orange-500 px-4 py-2 font-medium text-white disabled:opacity-50"
				>{text.addBox}</button
			>
		</form>
		{#if shelf.boxes.length === 0}<p class="rounded-xl bg-white p-8 text-center text-slate-500">
				{text.noBoxes}
			</p>{/if}
		<div class="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each shelf.boxes as box (box.id)}
				<article
					class="flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
					style:border-block-start="8px solid {box.color || '#ccc'}"
				>
					<div class="h-28"><CardImage card={getBoxCoverCard(box)} /></div>
					<div class="min-w-0 flex-1 space-y-2 p-4">
						{#if editing === box.id}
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
									onclick={() => saveEdit(box.id)}
									disabled={blocked || !editName.trim()}
									class="rounded bg-green-50 px-2 py-1 text-sm text-green-700">{text.save}</button
								><button
									onclick={() => (editing = null)}
									disabled={pending}
									class="rounded bg-slate-100 px-2 py-1 text-sm">{text.cancel}</button
								>
							</div>
						{:else}
							<h3 class="wrap-anywhere text-xl font-bold text-slate-800">{box.name}</h3>
							<div class="flex flex-wrap gap-2">
								<button
									onclick={() => toggleCover(box.id)}
									disabled={blocked}
									title={shelf.coverBoxId === box.id ? text.unsetShelfCover : text.setShelfCover}
									aria-label={shelf.coverBoxId === box.id
										? text.unsetShelfCover
										: text.setShelfCover}
									aria-pressed={shelf.coverBoxId === box.id}
									class="rounded p-1.5 text-sm bg-slate-50"><StarIcon size={18} /></button
								>
								<button
									onclick={() => startEdit(box)}
									disabled={blocked}
									title={text.edit}
									aria-label={text.edit}
									class="rounded p-1.5 text-sm bg-slate-50"><PencilIcon size={18} /></button
								>
								<button
									onclick={() => remove(box.id)}
									disabled={blocked}
									title={text.deleteBox}
									aria-label={text.deleteBox}
									class="rounded p-1.5 text-sm bg-slate-50"><TrashIcon size={18} /></button
								>
							</div>
						{/if}
						<p class="text-sm text-slate-500">{box.cards.length} {text.cards}</p>
						{#if box.coverCardId}<p class="text-sm text-blue-700">{text.cover}</p>{/if}
					</div>
					<a
						href={href(
							`/admin/shelves/${encodeURIComponent(shelfId)}/${encodeURIComponent(box.id)}`
						)}
						class="bg-orange-50 px-3 py-2 text-sm text-center text-orange-700">{text.openBox}</a
					>
				</article>
			{/each}
		</div>
	{/if}
</div>

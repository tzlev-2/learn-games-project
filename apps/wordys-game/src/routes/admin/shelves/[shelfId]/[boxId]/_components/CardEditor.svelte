<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import type { Card } from '$lib/types';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { cardEditor } from '$lib/services/card-editor';
	import { decodeImage } from '$lib/services/image-validation';
	import { parseCardDraft } from '$lib/content/content-model';
	import { contentLanguage as text, contentErrorMessage } from '$lib/services/language';
	import CardImage from '$lib/components/CardImage.svelte';

	let {
		shelfId,
		boxId,
		card = null,
		ondone
	}: { shelfId: string; boxId: string; card?: Card | null; ondone: () => void } = $props();
	const initial = untrack(() => ({ word: card?.word ?? '', revision: shelvesStore.revision }));
	let word = $state(initial.word);
	let file = $state<File | null>(null);
	let preview = $state<string | null>(null);
	let imageStatus = $state<'none' | 'loading' | 'valid' | 'invalid'>('none');
	let error = $state('');
	let pending = $state(false);
	let mounted = $state(false);
	onMount(() => {
		mounted = true;
	});
	let generation = 0;
	let decoder: AbortController | null = null;
	let destroyed = false;
	const validDraft = $derived(parseCardDraft({ word }));
	const canSubmit = $derived(
		mounted &&
			!pending &&
			!shelvesStore.error &&
			validDraft.isOk() &&
			imageStatus !== 'loading' &&
			imageStatus !== 'invalid' &&
			(card !== null || imageStatus === 'valid')
	);

	function clearImage() {
		generation += 1;
		decoder?.abort();
		decoder = null;
		if (preview) URL.revokeObjectURL(preview);
		preview = null;
		file = null;
		imageStatus = 'none';
	}
	async function selectFile(selected: File | null) {
		clearImage();
		error = '';
		if (!selected) return;
		const token = generation;
		decoder = new AbortController();
		imageStatus = 'loading';
		const decoded = await decodeImage(selected, decoder.signal);
		if (destroyed || generation !== token) return;
		if (decoded.isErr()) {
			imageStatus = 'invalid';
			error = text.invalidImage;
			return;
		}
		try {
			preview = URL.createObjectURL(selected);
			file = selected;
			imageStatus = 'valid';
		} catch {
			imageStatus = 'invalid';
			error = text.invalidImage;
		}
	}
	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!canSubmit) return;
		pending = true;
		error = '';
		const result = await cardEditor.saveCard({
			shelfId,
			boxId,
			cardId: card?.id,
			draft: { word },
			image: file,
			expectedRevision: initial.revision
		});
		if (destroyed) return;
		pending = false;
		if (result.isErr()) {
			error =
				contentErrorMessage(result.error) +
				(result.error.kind === 'compensation' ? ` (${result.error.ids.join(', ')})` : '');
			return;
		}
		clearImage();
		ondone();
	}
	function cancel() {
		if (!pending) {
			clearImage();
			ondone();
		}
	}
	onDestroy(() => {
		destroyed = true;
		clearImage();
	});
</script>

<form
	onsubmit={submit}
	class="min-w-0 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6"
	aria-busy={pending}
>
	<h3 class="text-lg font-semibold text-slate-700">{card ? text.editingCard : text.newCard}</h3>
	<div class="grid min-w-0 grid-cols-1 items-end gap-4 md:grid-cols-2">
		<div class="min-w-0 space-y-2">
			<label for="card-word" class="block font-medium text-slate-600">{text.word}</label>
			<input
				id="card-word"
				type="text"
				bind:value={word}
				placeholder={text.wordExample}
				disabled={pending || !mounted}
				aria-invalid={word.length > 0 && validDraft.isErr()}
				aria-describedby="card-help"
				class="min-h-12 w-full min-w-0 rounded-lg border border-slate-300 px-4 py-2"
			/>
		</div>
		<div class="min-w-0 space-y-2">
			<label for="card-image" class="block font-medium text-slate-600">{text.image}</label>
			<input
				id="card-image"
				type="file"
				accept="image/*"
				onchange={(event) => selectFile(event.currentTarget.files?.[0] ?? null)}
				disabled={pending || !mounted}
				class="min-h-12 w-full min-w-0 max-w-full text-sm file:me-2 file:rounded-lg file:border-0 file:bg-orange-50 file:px-3 file:py-3 file:text-orange-700"
			/>
		</div>
	</div>
	<p id="card-help" class="text-sm text-slate-600">{text.audioExplanation}</p>
	{#if word.length > 0 && validDraft.isErr()}<p role="status" class="text-red-700">
			{text.wordInvalid}
		</p>{/if}
	{#if imageStatus === 'loading'}<p role="status">{text.loadingImage}</p>{/if}
	{#if preview || card}
		<div class="space-y-2">
			<p class="text-sm text-slate-600">{text.preview}</p>
			<div class="h-32 w-32 overflow-hidden rounded-xl border border-slate-200">
				{#if preview}<img
						src={preview}
						alt={text.preview}
						class="h-full w-full object-contain"
					/>{:else}<CardImage {card} />{/if}
			</div>
			{#if card}<p class="text-sm text-slate-600">{text.pendingImageExplanation}</p>{/if}
		</div>
	{/if}
	{#if error}<p role="alert" class="wrap-anywhere rounded-lg bg-red-50 p-3 text-red-700">
			{error}
		</p>{/if}
	<div class="flex flex-wrap gap-2">
		<button
			type="submit"
			disabled={!canSubmit}
			class="min-h-12 rounded-lg bg-orange-500 px-6 py-2 font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
			>{pending ? text.saving : card ? text.update : text.add}</button
		>
		<button
			type="button"
			onclick={cancel}
			disabled={pending || !mounted}
			class="min-h-12 rounded-lg bg-slate-200 px-4 py-2 text-slate-700 disabled:opacity-50"
			>{text.cancel}</button
		>
	</div>
</form>

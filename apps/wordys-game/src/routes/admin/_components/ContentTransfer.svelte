<script lang="ts">
	import { onMount } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { language } from '$lib/services/language';
	import { createBrowserContentStorage } from '$lib/services/content-storage';
	import {
		createContentTransferService,
		downloadContent,
		withContentTransferLock
	} from '$lib/services/content-transfer-service';
	import {
		parseContentArchive,
		summarizeContent,
		type ContentSummary
	} from '$lib/services/content-transfer';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { cardImageStore } from '$lib/services/card-images.svelte';

	const text = language.contentTransfer;
	let service: ReturnType<typeof createContentTransferService> | undefined;
	let ready = $state(false);
	let busy = $state(false);
	let json = $state('');
	let summary = $state<ContentSummary | null>(null);
	let confirmed = $state(false);
	let message = $state('');
	let error = $state('');
	let files = $state<FileList>();
	let filename = $state('');

	onMount(() => {
		try {
			service = createContentTransferService(
				createBrowserContentStorage(localStorage, indexedDB),
				downloadContent
			);
			ready = true;
		} catch {
			error = text.errors.read;
		}
	});
	beforeNavigate((navigation) => {
		if (busy) navigation.cancel();
	});

	function resetPreview() {
		json = '';
		summary = null;
		confirmed = false;
		files = new DataTransfer().files;
		filename = '';
	}

	async function readFile(event: Event) {
		if (busy) return;
		const file = (event.currentTarget as HTMLInputElement).files?.[0];
		resetPreview();
		message = '';
		error = '';
		if (!file) return;
		busy = true;
		try {
			const content = await file.text();
			const parsed = parseContentArchive(content);
			if (parsed.isErr()) {
				error = text.errors[parsed.error.kind];
				return;
			}
			json = content;
			filename = file.name;
			summary = summarizeContent(parsed.value);
		} catch {
			error = text.errors.read;
		} finally {
			busy = false;
		}
	}

	async function exportContent() {
		if (!service || busy) return;
		busy = true;
		message = '';
		error = '';
		try {
			const result = await withContentTransferLock(() => service!.exportContent());
			if (result.isErr()) error = text.errors[result.error.kind];
			else message = text.exported;
		} catch {
			error = text.errors.download;
		} finally {
			busy = false;
		}
	}

	async function importContent() {
		if (!service || busy || !confirmed || !summary) return;
		busy = true;
		message = '';
		error = '';
		try {
			const result = await withContentTransferLock(() => service!.importContent(json, confirmed));
			if (result.isErr()) error = text.errors[result.error.kind];
			else {
				const loaded = shelvesStore.load();
				cardImageStore.invalidateAll();
				resetPreview();
				if (loaded.isErr()) error = text.errors.read;
				else message = text.imported;
			}
		} catch {
			error = text.errors.write;
		} finally {
			busy = false;
		}
	}
</script>

<section
	class="space-y-5 rounded-2xl border border-slate-100 bg-white p-6 text-slate-800 shadow-sm"
	aria-busy={busy}
>
	<div>
		<h2 class="text-xl font-semibold">{text.title}</h2>
		<p class="mt-2 text-sm text-slate-600">{text.description}</p>
	</div>
	<button
		class="transfer-button bg-slate-200 hover:bg-slate-300"
		onclick={exportContent}
		disabled={busy || !ready}
	>
		{text.export}
	</button>
	<div class="space-y-3 border-t border-slate-200 pt-5">
		<h3 class="font-semibold">{text.import}</h3>
		<label for="content-file" class="block text-sm">{text.file}</label>
		<input
			id="content-file"
			type="file"
			accept=".json,application/json"
			bind:files
			onchange={readFile}
			disabled={busy || !ready}
			class="max-w-full text-sm"
		/>
		{#if summary}
			<p class="text-sm break-all">{filename}</p>
			<p class="font-medium" data-testid="content-summary">{text.summary(summary)}</p>
			<p class="text-sm leading-relaxed text-slate-600">{text.replace}</p>
			<label class="flex items-start gap-3 text-sm">
				<input
					type="checkbox"
					bind:checked={confirmed}
					disabled={busy}
					class="mt-1 accent-orange-700"
				/>
				<span>{text.confirm}</span>
			</label>
			<div class="flex flex-wrap gap-3">
				<button
					class="transfer-button bg-orange-700 text-white hover:bg-orange-800"
					onclick={importContent}
					disabled={busy || !confirmed}>{text.apply}</button
				>
				<button
					class="transfer-button bg-slate-100 hover:bg-slate-200"
					onclick={resetPreview}
					disabled={busy}>{language.cancel}</button
				>
			</div>
		{/if}
	</div>
	{#if busy}<p role="status" class="text-sm">{text.working}</p>{/if}
	{#if error}<p role="alert" class="text-sm text-red-800">{error}</p>{/if}
	{#if message}<p role="status" class="text-sm text-green-800">{message}</p>{/if}
</section>

<style>
	.transfer-button {
		min-height: 44px;
		padding: 8px 16px;
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
	}
	.transfer-button:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.transfer-button:focus-visible,
	input:focus-visible {
		outline: 2px solid #c2410c;
		outline-offset: 3px;
	}
</style>

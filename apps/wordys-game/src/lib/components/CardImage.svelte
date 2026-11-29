<script lang="ts">
	import { untrack } from 'svelte';
	import type { Card } from '$lib/types';
	import { ensureCardImage, getCardImageState } from '$lib/services/assets';
	import { cardImageStore } from '$lib/services/card-images.svelte';
	import { contentLanguage as text } from '$lib/services/language';
	let { card, class: className = '' }: { card?: Pick<Card, 'id' | 'word'> | null; class?: string } =
		$props();
	const image = $derived(card ? getCardImageState(card) : null);
	function loadCurrentImage() {
		const id = card?.id;
		const revision = image?.revision;
		if (id && revision !== undefined)
			untrack(() => {
				void ensureCardImage({ id });
			});
	}
	$effect(loadCurrentImage);
	function imageError(id: string, revision: number) {
		return () => cardImageStore.reportError(id, revision);
	}
</script>

<div class="flex h-full w-full min-w-0 items-center justify-center bg-slate-100 {className}">
	{#if image?.status === 'ready' && card}
		{#key `${card.id}:${image.revision}:${image.url}`}
			<img
				src={image.url}
				alt={card.word}
				class="h-full w-full object-contain"
				onerror={imageError(card.id, image.revision)}
			/>
		{/key}
	{:else}
		<span class="p-2 text-center text-sm text-slate-500" role="status">
			{image?.status === 'loading'
				? text.loadingImage
				: image?.status === 'error'
					? text.imageFailed
					: text.missingImage}
		</span>
	{/if}
</div>

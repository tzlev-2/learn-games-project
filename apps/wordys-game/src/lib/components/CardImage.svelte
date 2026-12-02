<script lang="ts">
	import { untrack } from 'svelte';
	import type { Card } from '$lib/types';
	import { ensureCardImage, getCardImageState, missingImageUrl } from '$lib/services/assets';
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
		<div class="image-status" role="status">
			{#if image?.status !== 'loading'}
				<img class="missing-image" src={missingImageUrl} alt="" />
			{/if}
			<span>
				{image?.status === 'loading'
					? text.loadingImage
					: image?.status === 'error'
						? text.imageFailed
						: text.missingImage}
			</span>
		</div>
	{/if}
</div>

<style>
	.image-status {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
		inline-size: 100%;
		block-size: 100%;
		min-block-size: 0;
		padding: 0.5rem;
		text-align: center;
		font-size: 0.75rem;
		line-height: 1.25;
		color: #64748b;
	}
	.missing-image {
		flex: 1;
		min-block-size: 0;
		inline-size: 100%;
		object-fit: contain;
	}
	.image-status span {
		flex-shrink: 0;
		overflow-wrap: anywhere;
	}
</style>

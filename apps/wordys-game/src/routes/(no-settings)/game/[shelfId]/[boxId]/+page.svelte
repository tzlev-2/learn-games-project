<script lang="ts">
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { ensureCardImages, isCardImageReady } from '$lib/services/assets';
	import { parseCardQuery } from '$lib/content/selection';
	import { selectionLink } from '$lib/navigation/return-target';
	import { useSession } from '$lib/game/session-context';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import { IconButton, XIcon, Button } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	import GameContainer from './_components/GameContainer.svelte';
	const session = useSession();
	const navigation = useNavigation();
	let mounted = $state(false);
	let loading = $state(true);
	let excluded = $state(false);
	let unavailable = $state(false);
	let navigationError = $state(false);
	let shelf = $derived(shelvesStore.shelves.find((item) => item.id === page.params.shelfId));
	let box = $derived(shelf?.boxes.find((item) => item.id === page.params.boxId));
	let selection = $derived(box ? parseCardQuery(page.url.searchParams.get('cards'), box) : null);
	let cards = $derived(
		box && selection?.isOk()
			? box.cards.filter((card) => selection.value.ids.includes(card.id))
			: []
	);
	let sessionKey = $derived(page.url.pathname + page.url.search);
	onMount(() => {
		mounted = true;
	});
	// גבול IO: הכנת התמונות מתבטלת בהחלפת כתובת או גרסת תוכן.
	function prepareSessionImages() {
		if (!mounted) return;
		const key = sessionKey;
		const selected = cards.map((card) => ({ ...card }));
		const revision = shelvesStore.revision;
		void revision;
		let active = true;
		loading = true;
		void ensureCardImages(selected)
			.then(() => {
				if (!active) return;
				const ready = selected.filter(isCardImageReady);
				excluded = ready.length !== selected.length;
				unavailable = selected.length > 0 && ready.length === 0;
				if (ready.length) {
					const entered = untrack(() =>
						session.enter(
							key,
							ready.map((card) => ({ ...card, contentRevision: `${revision}:${card.word}` }))
						)
					);
					if (entered.isErr()) unavailable = true;
				}
				loading = false;
			})
			.catch((cause: unknown) => {
				if (active) {
					loading = false;
					unavailable = true;
					console.warn('[wordys] image preparation failed', cause);
				}
			});
		return () => {
			active = false;
		};
	}
	$effect(prepareSessionImages);
	function exit() {
		void navigation
			.go(box && shelf ? selectionLink(shelf.id, box.id) : '/select')
			.then((result) => {
				navigationError = result.isErr() && result.error.kind === 'failed';
			});
	}
</script>

{#if navigationError}<p role="alert">{language.game.navigationFailed}</p>{/if}
{#if !box || !shelf || selection?.isErr() || !cards.length || unavailable}
	<div class="recovery">
		<p>
			{!box || !shelf
				? language.game.missingGame
				: unavailable
					? language.game.imageUnavailable
					: language.game.noCards}
		</p>
		<Button onclick={exit} disabled={!mounted}>{language.game.chooseCards}</Button>
	</div>
{:else if loading}<div class="recovery" role="status">{language.game.loadingImages}</div>
{:else}
	{#if excluded}<p class="excluded" role="status">{language.game.imagesExcluded}</p>{/if}
	<GameContainer onExit={exit} turnsPerReward={session.policy.turnsPerReward} />
	<div class="exit-navigation">
		<IconButton label={language.exitLabel} onclick={exit} class="wd-exit-btn wd-navigation-button"
			>{#snippet icon()}<XIcon size={20} />{/snippet}</IconButton
		>
	</div>
{/if}

<style>
	.recovery {
		min-block-size: 100svh;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 5rem 1rem 1rem;
		gap: 1rem;
		text-align: center;
	}
	.exit-navigation {
		position: absolute;
		inset-block-start: 1rem;
		inset-inline-start: 1rem;
		z-index: 40;
	}
	.excluded {
		padding: 5rem 1rem 0;
		text-align: center;
		color: #9a3412;
	}
	:global(.wd-exit-btn) {
		background: #ffffffb0;
		color: #334155;
	}
</style>

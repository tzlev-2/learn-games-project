<script lang="ts">
	import { device } from '$lib/services/device.svelte';
	import { deviceText } from '$lib/services/language';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { shelvesStore } from '$lib/stores/shelves.svelte';
	import { ensureCardImages, isCardImageReady, preloadSessionAudio } from '$lib/services/assets';
	import { parseCardQuery } from '$lib/content/selection';
	import { selectionLink } from '$lib/navigation/return-target';
	import { useSession } from '$lib/game/session-context';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import { Button } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	import GameContainer from './_components/GameContainer.svelte';
	import GameHeader from './_components/GameHeader.svelte';
	const session = useSession();
	const navigation = useNavigation();
	let mounted = $state(false);
	let loading = $state(true);
	let excluded = $state(false);
	let unavailable = $state(false);
	let navigationError = $state(false);
	let assigned = $derived(
		page.params.shelfId === 'device' &&
			page.params.boxId === 'current' &&
			page.url.searchParams.get('paired') === '1'
	);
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
		if (assigned) {
			const practice = device.practice;
			unavailable =
				!practice ||
				untrack(() => session.enter(practice.key, practice.cards, practice.source).isErr());
			loading = false;
			return;
		}
		const key = sessionKey;
		const selected = cards.map((card) => ({ ...card }));
		const revision = shelvesStore.revision;
		void revision;
		let active = true;
		loading = true;
		// הקול נטען במקביל לתמונות ואינו מעכב את תחילת המשחק.
		preloadSessionAudio(selected);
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
			.go(
				assigned
					? (device.practice?.back ?? '/select')
					: box && shelf
						? selectionLink(shelf.id, box.id)
						: '/select'
			)
			.then((result) => {
				navigationError = result.isErr() && result.error.kind === 'failed';
			});
	}
</script>

{#if (assigned ? !device.practice : !box || !shelf || selection?.isErr() || !cards.length) || unavailable}
	<div class="recovery-page">
		<GameHeader onExit={exit} />
		{#if navigationError}<p class="navigation-error" role="alert">
				{language.game.navigationFailed}
			</p>{/if}
		<div class="recovery">
			<p>
				{assigned && device.issue
					? deviceText.error[device.issue]
					: !box || !shelf
						? language.game.missingGame
						: unavailable
							? language.game.imageUnavailable
							: language.game.noCards}
			</p>
			<Button onclick={exit} disabled={!mounted}>{language.game.chooseCards}</Button>
		</div>
	</div>
{:else if loading}<div class="recovery-page">
		<GameHeader onExit={exit} />
		{#if navigationError}<p class="navigation-error" role="alert">
				{language.game.navigationFailed}
			</p>{/if}
		<div class="recovery" role="status">{language.game.loadingImages}</div>
	</div>
{:else}
	<GameContainer
		onExit={exit}
		turnsPerReward={session.policy.turnsPerReward}
		{excluded}
		{navigationError}
	/>
{/if}

<style>
	.navigation-error {
		padding: 0.5rem;
		text-align: center;
		color: #9a3412;
	}
	.recovery-page {
		block-size: 100%;
		display: flex;
		flex-direction: column;
	}
	.recovery {
		flex: 1;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		gap: 1rem;
		text-align: center;
	}
</style>

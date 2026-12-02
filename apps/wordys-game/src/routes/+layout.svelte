<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { beforeNavigate, afterNavigate, goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { BoosterContainer, configStore, type Config } from 'learn-booster-kit';
	import { boosterService } from 'learn-booster-kit';
	import { settings } from '$lib/stores/settings.svelte';
	import { createSessionController } from '$lib/game/session-controller.svelte';
	import { provideSession } from '$lib/game/session-context';
	import { createSessionNavigation } from '$lib/navigation/session-navigation';
	import { provideNavigation } from '$lib/navigation/navigation-context';
	import { language } from '$lib/services/language';

	// התאמת גובה המשחק גם כשהמקלדת המובנית מצמצמת רק את ה־visual viewport.
	function fitGameViewport(element: HTMLElement) {
		const viewport = window.visualViewport;
		const update = () => {
			element.style.blockSize = `${Math.min(window.innerHeight, viewport?.height ?? window.innerHeight)}px`;
		};
		update();
		viewport?.addEventListener('resize', update);
		window.addEventListener('resize', update);
		return () => {
			viewport?.removeEventListener('resize', update);
			window.removeEventListener('resize', update);
			element.style.removeProperty('block-size');
		};
	}

	let { children } = $props();
	let config = $state<Config>();
	const session = provideSession(
		createSessionController(() => ({
			...settings.snapshot,
			boosterEnabled: settings.boosterEnabled && config !== undefined,
			turnsPerReward: config?.turnsPerReward ?? Number.MAX_SAFE_INTEGER
		}))
	);
	const navigation = provideNavigation(createSessionNavigation(session, goto));
	beforeNavigate(({ to }) => {
		if (to?.url.pathname.startsWith('/admin')) session.pause();
	});
	afterNavigate(({ from, to }) => {
		if (
			from?.url.pathname.startsWith('/game/') &&
			!to?.url.pathname.startsWith('/game/') &&
			!to?.url.pathname.startsWith('/admin')
		)
			session.exit();
	});
	onMount(() => {
		const loaded = settings.load();
		if (loaded.isErr()) console.warn('[wordys] settings recovery', loaded.error);
		const unsubscribe = configStore.subscribe((value) => {
			config = value;
		});
		void boosterService
			.init()
			.catch((cause: unknown) => console.warn('[wordys] config initialization failed', cause));
		return () => {
			unsubscribe();
			navigation.dispose();
			session.dispose();
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{language.gameTitle}</title>
</svelte:head>
<div
	{@attach page.url.pathname.startsWith('/game/') ? fitGameViewport : undefined}
	class="min-h-screen bg-linear-to-b from-orange-100 to-yellow-50 font-sans relative"
	dir="rtl"
	class:game-route={page.url.pathname.startsWith('/game/')}
>
	{@render children()}
	<BoosterContainer />
</div>

<style>
	.game-route {
		block-size: 100dvh;
		min-block-size: 0;
		overflow: hidden;
	}
	:global(body:has(.game-route)) {
		overflow: hidden;
		overscroll-behavior: none;
	}
</style>

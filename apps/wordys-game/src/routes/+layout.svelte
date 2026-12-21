<script lang="ts">
	import './layout.css';
	import { device } from '$lib/services/device.svelte';
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';
	import { beforeNavigate, afterNavigate, goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { BoosterContainer, configStore, type Config } from 'learn-booster-kit';
	import { initializeBooster } from '$lib/services/booster-init';
	import { settings } from '$lib/stores/settings.svelte';
	import { createSessionController } from '$lib/game/session-controller.svelte';
	import { provideSession } from '$lib/game/session-context';
	import { createSessionNavigation } from '$lib/navigation/session-navigation';
	import { provideNavigation } from '$lib/navigation/navigation-context';
	import { appPath, localPath } from '$lib/navigation/app-path';
	import { language } from '$lib/services/language';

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
	let ready = $state(false);
	let config = $state<Config>();
	const game = $derived(localPath(page.url.pathname).startsWith('/game/'));
	const session = provideSession(
		createSessionController(() => ({
			...settings.snapshot,
			boosterEnabled: settings.boosterEnabled && ready,
			turnsPerReward: config?.turnsPerReward ?? Number.MAX_SAFE_INTEGER
		}))
	);
	const navigation = provideNavigation(
		createSessionNavigation(session, (target) => goto(appPath(target)))
	);
	const isAdmin = (path: string) =>
		localPath(path).startsWith('/admin') || localPath(path) === '/settings';
	beforeNavigate(({ to }) => {
		if (to?.url && isAdmin(to.url.pathname)) session.pause();
	});
	afterNavigate(({ from, to }) => {
		if (
			from?.url &&
			localPath(from.url.pathname).startsWith('/game/') &&
			to?.url &&
			!localPath(to.url.pathname).startsWith('/game/') &&
			!isAdmin(to.url.pathname)
		) {
			if (device.practice) device.stopPractice();
			else session.exit();
		}
	});
	onMount(() => {
		let mounted = true;
		const disconnect = device.connect(session);
		const unsubscribe = configStore.subscribe((value) => {
			config = value;
		});
		void initializeBooster()
			.then(() => {
				if (mounted) ready = true;
			})
			.catch((cause) => console.warn('[wordys] config initialization failed', cause));
		return () => {
			mounted = false;
			unsubscribe();
			disconnect();
			navigation.dispose();
			session.dispose();
		};
	});
</script>

<svelte:head><link rel="icon" href={favicon} /><title>{language.gameTitle}</title></svelte:head>
<div
	{@attach game ? fitGameViewport : undefined}
	class="min-h-screen bg-linear-to-b from-orange-100 to-yellow-50 font-sans relative"
	dir="rtl"
	class:game-route={game}
>
	{@render children()}
	{#if ready}<BoosterContainer />{/if}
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

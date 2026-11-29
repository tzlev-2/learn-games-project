<script lang="ts">
	import './layout.css';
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
<div class="min-h-screen bg-linear-to-b from-orange-100 to-yellow-50 font-sans relative" dir="rtl">
	{@render children()}
	<BoosterContainer />
</div>

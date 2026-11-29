<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	import { onMount } from 'svelte';
	import { preloadAllAssets } from '$lib/services/assets';

	let { children } = $props();
	import { BoosterContainer } from 'learn-booster-kit';
	import { initializeBooster } from '$lib/services/booster-init';
	let ready = $state(false);

	onMount(() => {
		let mounted = true;
		void initializeBooster()
			.then(() => {
				if (mounted) ready = true;
			})
			.catch((error) => console.error('Booster initialization failed', error));
		// טעינה מוקדמת של כל הנכסים (תמונות וסאונד) ברקע
		preloadAllAssets();
		return () => {
			mounted = false;
		};
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Wordy's</title>
</svelte:head>

<div
	class="
		min-h-screen bg-linear-to-b from-orange-100
		to-yellow-50 font-sans relative"
	dir="rtl"
>
	{@render children()}
	{#if ready}<BoosterContainer />{/if}
</div>

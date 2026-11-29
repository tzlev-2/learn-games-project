<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { BoosterContainer } from 'learn-booster-kit';
	import { initializeBooster } from '$lib/services/booster-init';
	import { onMount } from 'svelte';
	import '$lib/content';

	let { children } = $props();
	let ready = $state(false);

	onMount(() => {
		let mounted = true;
		void initializeBooster().then(() => { if (mounted) ready = true; })
			.catch((error) => console.error('Failed to initialize booster', error));
		return () => { mounted = false; };
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
{#if ready}<BoosterContainer />{/if}

<script lang="ts">
	import { page } from '$app/state';
	import { localPath } from '$lib/navigation/app-path';
	import SettingsButton from '$lib/components/SettingsButton.svelte';
	let { children } = $props();
	let game = $derived(localPath(page.url.pathname).startsWith('/game/'));
</script>

<div id="no-settings-layout" class:game-layout={game}>
	{#if !game}
		<div class="settings-navigation"><SettingsButton tooltipAlign="end" /></div>
	{/if}
	{@render children()}
</div>

<style>
	.game-layout {
		block-size: 100%;
		min-block-size: 0;
	}
	.settings-navigation {
		position: absolute;
		inset-block-start: 1rem;
		inset-inline-end: 1rem;
		z-index: 40;
	}
</style>

<script lang="ts">
	import { onMount } from 'svelte';
	import { CooldownRing } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	let { onClick, disabled, until, duration } = $props<{
		onClick: () => void;
		disabled: boolean;
		until: number;
		duration: number;
	}>();
	let now = $state(0);
	onMount(() => {
		now = Date.now();
		const timer = setInterval(() => {
			now = Date.now();
		}, 100);
		return () => clearInterval(timer);
	});
</script>

<div id="hintButton">
	<button
		onclick={onClick}
		disabled={disabled || now < until}
		title={language.game.hint}
		aria-label={language.game.requestHint}>💡</button
	>
	{#if now < until}<CooldownRing
			untilTs={until}
			durationMs={duration}
			reserveSpace={false}
			ringClass="h-12 w-12"
			message={language.game.hintCooldown}
		/>{/if}
</div>

<style>
	#hintButton {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	button {
		inline-size: 70px;
		block-size: 70px;
		border: 2px solid #fbbf24;
		border-radius: 50%;
		background: white;
		font-size: 2rem;
		flex-shrink: 0;
	}
	button:disabled {
		opacity: 0.5;
	}
</style>

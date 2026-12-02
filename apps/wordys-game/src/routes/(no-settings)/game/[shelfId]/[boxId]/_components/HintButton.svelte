<script lang="ts">
	import { onMount } from 'svelte';
	import { CooldownRing, LightbulbIcon } from 'learn-booster-kit';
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
		aria-label={language.game.requestHint}
		><span class:cooling={now < until}><LightbulbIcon size="1em" /></span></button
	>
	{#if now < until}
		<div class="hint-cooldown" role="status" aria-label={language.game.hintCooldown}>
			<CooldownRing
				untilTs={until}
				durationMs={duration}
				reserveSpace={false}
				ringClass="wd-hint-ring"
			/>
		</div>
	{/if}
</div>

<style>
	#hintButton {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	button {
		inline-size: var(--input-size, 56px);
		block-size: var(--input-size, 56px);
		border: 2px solid #fbbf24;
		border-radius: 50%;
		background: white;
		font-size: clamp(1.5rem, 3.5dvh, 2rem);
		flex-shrink: 0;
	}
	.cooling {
		visibility: hidden;
	}
	.hint-cooldown {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: white;
		pointer-events: none;
	}
	:global(.wd-hint-ring) {
		inline-size: var(--input-size, 56px);
		block-size: var(--input-size, 56px);
	}
	button:disabled {
		opacity: 0.5;
	}
</style>

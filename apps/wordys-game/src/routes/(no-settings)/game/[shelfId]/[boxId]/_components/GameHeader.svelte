<script lang="ts">
	import { HeaderBar, IconButton, XIcon, ProgressWidget } from 'learn-booster-kit';
	import SettingsButton from '$lib/components/SettingsButton.svelte';
	import { language } from '$lib/services/language';
	interface Props {
		onExit: () => void;
		completed?: number;
		total?: number;
		endless?: boolean;
		rewardEnabled?: boolean;
		rewardWins?: number;
		turnsPerReward?: number;
	}
	let {
		onExit,
		completed = 0,
		total = 0,
		endless = false,
		rewardEnabled = false,
		rewardWins = 0,
		turnsPerReward = 1
	}: Props = $props();
</script>

<HeaderBar variant="compact" class="wd-game-header">
	{#snippet leftActions()}
		<IconButton
			label={language.exitLabel}
			onclick={onExit}
			variant="floating"
			class="wd-navigation-button"
		>
			{#snippet icon()}<XIcon size={22} />{/snippet}
		</IconButton>
	{/snippet}
	{#snippet centerInfo()}
		<div class="header-progress">
			{#if total > 0 && !endless}
				<ProgressWidget
					value={completed}
					max={total}
					label={language.game.roundProgress}
					variant="compact"
				/>
			{:else if endless}
				<p>{language.game.roundProgress}: <bdi>{completed}</bdi></p>
			{:else}<span class="game-title">{language.gameTitle}</span>{/if}
			{#if rewardEnabled}
				<ProgressWidget
					value={rewardWins}
					max={turnsPerReward}
					label={language.game.progress}
					variant="compact"
				/>
			{/if}
		</div>
	{/snippet}
	{#snippet rightActions()}<SettingsButton />{/snippet}
</HeaderBar>

<style>
	:global(.wd-game-header) {
		position: relative;
		z-index: 40;
		gap: clamp(0.5rem, 2vw, 1.5rem);
		padding-inline: max(0.5rem, env(safe-area-inset-left)) max(0.5rem, env(safe-area-inset-right));
		padding-block-start: max(0.5rem, env(safe-area-inset-top));
	}
	:global(.wd-game-header > div) {
		min-inline-size: 0;
	}
	.header-progress {
		inline-size: min(100%, 42rem);
		min-inline-size: 0;
		display: flex;
		align-items: center;
		gap: clamp(1rem, 4vw, 3rem);
	}
	.header-progress > :global(*) {
		flex: 1;
	}
	.game-title {
		text-align: center;
		font-weight: 800;
	}
	p {
		font-size: 0.875rem;
		text-align: center;
	}
	@media (max-width: 600px) {
		.header-progress {
			flex-direction: column;
			align-items: stretch;
			gap: 0.25rem;
		}
	}
</style>

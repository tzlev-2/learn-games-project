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
		<div class="header-progress" class:without-reward={!rewardEnabled}>
			{#if rewardEnabled}
				<div class="reward-progress">
					<ProgressWidget
						value={rewardWins}
						max={turnsPerReward}
						label={language.game.progress}
						variant="compact"
					/>
				</div>
			{/if}
			{#if total > 0 || endless}
				<div class="round-progress" role="group" aria-label={language.game.roundProgress}>
					<span>{language.game.roundProgress}</span>
					<bdi dir="ltr"
						>{completed}{#if !endless}/{total}{/if}</bdi
					>
				</div>
			{:else if !rewardEnabled}<span class="game-title">{language.gameTitle}</span>{/if}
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
		inline-size: min(100%, 72rem);
		min-inline-size: 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 4fr) minmax(0, 1fr);
		align-items: center;
		gap: clamp(0.5rem, 2vw, 1.5rem);
	}
	.reward-progress {
		grid-column: 2;
		grid-row: 1;
		min-inline-size: 0;
	}
	/* מידות לתלמיד חלות רק בכותרת המשחק, בלי להגדיל את צרכני הקיט האחרים. */
	.reward-progress :global(.compact-info) {
		font-size: clamp(24px, 2.4vw, 32px);
		font-weight: 700;
		line-height: 1.2;
		margin-block-end: 8px;
	}
	.reward-progress :global(.compact-track) {
		block-size: clamp(28px, 3vw, 40px);
		border: 2px solid #94a3b8;
	}
	.round-progress {
		grid-column: 1;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.125rem;
		font-size: clamp(14px, 1.3vw, 18px);
		line-height: 1.4;
		text-align: center;
	}
	.round-progress bdi {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.without-reward {
		display: flex;
		justify-content: center;
	}
	.game-title {
		text-align: center;
		font-weight: 800;
	}
	@media (max-width: 600px) {
		.header-progress {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.25rem;
		}
		.reward-progress {
			grid-column: 1;
		}
		.round-progress {
			grid-row: 2;
			flex-direction: row;
			justify-content: center;
			gap: 0.375rem;
		}
	}
</style>

<script lang="ts">
	import { HeaderBar, IconButton, XIcon } from 'learn-booster-kit';
	import DeliveryStatus from '$lib/components/DeliveryStatus.svelte';
	import { device } from '$lib/services/device.svelte';
	import RewardProgress from './RewardProgress.svelte';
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
					<RewardProgress value={rewardWins} max={turnsPerReward} label={language.game.progress} />
				</div>
			{/if}
			{#if device.practice}<div class="sync-status"><DeliveryStatus /></div>{/if}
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
		/* רוחב ביחס למסך: תיבת המרכז של HeaderBar מתכווצת לתוכן. */
		inline-size: min(64rem, calc(100vw - 8.5rem));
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
	.sync-status {
		grid-column: 3;
		grid-row: 1;
		font-size: 0.8rem;
		text-align: center;
	}
	.round-progress {
		grid-column: 1;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.125rem;
		font-size: clamp(12px, 1vw, 15px);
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
	/* טלפון, וגם טאבלט לאורך: הפס מקבל את כל הרוחב והמונה יורד מתחתיו. */
	@media (max-width: 600px), (max-width: 900px) and (orientation: portrait) {
		.header-progress {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.25rem;
		}
		.reward-progress {
			grid-column: 1;
		}
		.sync-status {
			grid-row: 3;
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

<script lang="ts">
	import { Button, TrophyIcon } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	let {
		onReplay,
		onExit,
		onReward,
		rewardEnabled = false,
		pending = false
	} = $props<{
		onReplay: () => void;
		onExit: () => void;
		onReward: () => void;
		rewardEnabled?: boolean;
		pending?: boolean;
	}>();
</script>

<section class="completion" aria-label={language.game.completed}>
	<div class="trophy" aria-hidden="true"><TrophyIcon size="1em" /></div>
	<h2>{language.ttsWellDone}</h2>
	<p>{language.game.completed}</p>
	<div class="completion-actions">
		<Button onclick={onReplay} disabled={pending} class="wd-btn-green wd-completion-btn"
			>{language.completionReplay}</Button
		>
		<Button variant="secondary" onclick={onExit} class="wd-btn-slate wd-completion-btn"
			>{language.completionExit}</Button
		>
		{#if rewardEnabled}<Button
				onclick={onReward}
				disabled={pending}
				class="wd-btn-purple wd-completion-btn">{language.completionReward}</Button
			>{/if}
	</div>
</section>

<style>
	.completion {
		flex: 1;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(0.5rem, 2dvh, 1rem);
		padding: 1rem;
		text-align: center;
	}
	.trophy {
		font-size: clamp(2rem, 12dvh, 7rem);
		line-height: 1.2;
	}
	h2 {
		font-weight: 900;
		font-size: clamp(1.5rem, 6dvh, 4rem);
		color: #f97316;
	}
	p {
		font-size: clamp(1rem, 3dvh, 1.5rem);
		color: #475569;
	}
	.completion-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: clamp(0.5rem, 2dvh, 1rem);
		margin-block-start: 0.5rem;
		max-inline-size: 48rem;
	}
</style>

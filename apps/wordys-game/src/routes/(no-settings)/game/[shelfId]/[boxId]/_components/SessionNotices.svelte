<script lang="ts">
	import { Button } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	let { rewardError, audioError, pending, onRetry } = $props<{
		rewardError: boolean;
		audioError: boolean;
		pending: boolean;
		onRetry: () => void;
	}>();
</script>

{#if rewardError}<div class="notice" role="alert">
		<p>{language.game.rewardFailed}</p>
		<Button onclick={onRetry} disabled={pending}>{language.game.retryReward}</Button>
	</div>{/if}
{#if audioError}<p class="notice" role="status">{language.game.audioFailed}</p>{/if}

<style>
	/* כרטיס צף — המיקום נקבע במיכל ההודעות של GameContainer. */
	.notice {
		pointer-events: auto;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		max-inline-size: 36rem;
		margin: 0;
		padding: 0.4rem 0.9rem;
		border-radius: 12px;
		background: rgba(255, 255, 255, 0.95);
		box-shadow: 0 4px 14px rgba(146, 64, 14, 0.18);
		font-size: 0.875rem;
		text-align: center;
		color: #9a3412;
		overflow-wrap: anywhere;
	}
	.notice p {
		margin: 0;
	}
</style>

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
	.notice {
		padding: 0.25rem 0.75rem;
		font-size: 0.875rem;
		flex-shrink: 0;
		margin-inline: auto;
		max-inline-size: 48rem;
		text-align: center;
		color: #9a3412;
		overflow-wrap: anywhere;
	}
</style>

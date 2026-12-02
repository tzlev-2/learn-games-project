<script lang="ts">
	import { GameShell } from 'learn-booster-kit';
	import { settings } from '$lib/stores/settings.svelte';
	import { language } from '$lib/services/language';
	import { useSession } from '$lib/game/session-context';
	import { removeLastInputCharacter } from '$lib/game/input-model';
	import { getCardImageState } from '$lib/services/assets';
	import GameHeader from './GameHeader.svelte';
	import GameControls from './GameControls.svelte';
	import ImageDisplay from './ImageDisplay.svelte';
	import VirtualKeyboard from './VirtualKeyboard.svelte';
	import Feedback from './Feedback.svelte';
	import SessionNotices from './SessionNotices.svelte';
	import CompletionScreen from './CompletionScreen.svelte';
	let {
		onExit,
		turnsPerReward,
		excluded = false,
		navigationError = false
	} = $props<{
		onExit: () => void;
		turnsPerReward: number;
		excluded?: boolean;
		navigationError?: boolean;
	}>();
	const session = useSession();
	let state = $derived(session.state);
	let current = $derived(state?.current);
	let image = $derived(current ? getCardImageState({ id: current.cardId }) : null);
	let locked = $derived(state?.phase !== 'answering');
	let finished = $derived(
		state?.phase === 'completed' || (state?.phase === 'reward' && !state.current)
	);
	function edit(value: string, source: 'physical' | 'virtual' | 'composition', letter?: string) {
		if (!state || !current) return state?.typedValue ?? '';
		session.dispatch({
			type: 'edit',
			generation: state.generation,
			occurrenceId: current.occurrenceId,
			value,
			source,
			now: Date.now(),
			letter
		});
		return session.state?.typedValue ?? '';
	}
</script>

{#if state}
	<div class="game-container" data-phase={state.phase}>
		<GameShell layout="fill" background="none">
			{#snippet header()}
				<GameHeader
					{onExit}
					completed={state.completedCount}
					total={state.queue.length}
					endless={state.roundRepetitions === 0}
					rewardEnabled={settings.boosterEnabled}
					rewardWins={state.winsSinceLastReward}
					{turnsPerReward}
				/>
			{/snippet}
			<div class="game-body">
				{#if excluded}<p class="notice" role="status">{language.game.imagesExcluded}</p>{/if}
				{#if navigationError}<p class="notice" role="alert">
						{language.game.navigationFailed}
					</p>{/if}
				<SessionNotices
					rewardError={state.rewardError}
					audioError={state.audioError}
					pending={state.phase === 'reward'}
					onRetry={() => session.dispatch({ type: 'retry-reward' })}
				/>
				{#if finished}
					<CompletionScreen
						onReplay={() => session.dispatch({ type: 'restart' })}
						{onExit}
						onReward={() => session.dispatch({ type: 'manual-reward' })}
						pending={state.phase === 'reward'}
						rewardEnabled={settings.boosterEnabled &&
							state.winsSinceLastReward > 0 &&
							!state.reward}
					/>
				{:else if current}
					<div id="gameContent">
						<div id="imageSection">
							<div class="image-card">
								{#if image?.status === 'ready'}<ImageDisplay
										src={image.url}
										alt={current.targetWord}
										onclick={() => session.dispatch({ type: 'speak-current' })}
										disabled={locked}
									/>{:else}<p>{language.game.loadingImages}</p>{/if}
							</div>
						</div>
						<GameControls {locked} onEdit={edit} />
					</div>
					{#if settings.virtualKeyboardMode !== 'none'}
						<div class="keyboard-slot">
							<VirtualKeyboard
								mode={settings.virtualKeyboardMode}
								targetWord={current.targetWord}
								disabled={locked}
								onKeyPress={(char) => edit(state!.typedValue + char, 'virtual', char)}
								onDelete={() => edit(removeLastInputCharacter(state!.typedValue), 'virtual')}
							/>
						</div>{/if}
				{:else}<p class="notice" role="status">{language.game.preparing}</p>{/if}
			</div></GameShell
		>
		<Feedback show={state.phase === 'feedback'} />
	</div>
{/if}

<style>
	.game-container {
		block-size: 100%;
		min-block-size: 0;
	}
	.game-body {
		block-size: 100%;
		min-block-size: 0;
		display: flex;
		flex-direction: column;
	}
	#gameContent {
		flex: 1;
		min-block-size: 0;
		min-inline-size: 0;
		display: grid;
		grid-template-columns: minmax(0, 0.34fr) minmax(0, 0.66fr);
		gap: clamp(8px, 2vw, 24px);
		padding: clamp(8px, 1.8vmin, 24px);
		inline-size: 100%;
	}
	#imageSection {
		min-inline-size: 0;
		min-block-size: 0;
		display: grid;
		place-items: center;
		container-type: size;
	}
	.image-card {
		inline-size: min(100cqw, 100cqh);
		block-size: min(100cqw, 100cqh);
		border-radius: 1rem;
		background: white;
		box-shadow: 0 8px 20px #0002;
	}
	.keyboard-slot {
		flex: 0 0 clamp(128px, 36dvh, 320px);
		min-block-size: 0;
		padding-block-end: env(safe-area-inset-bottom);
	}
	.notice {
		flex-shrink: 0;
		padding: 0.25rem 0.75rem;
		text-align: center;
		font-size: 0.875rem;
		color: #9a3412;
		overflow-wrap: anywhere;
	}
	@media (max-width: 900px) and (orientation: portrait) {
		#gameContent {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: minmax(0, 0.36fr) minmax(0, 0.64fr);
		}
	}
</style>

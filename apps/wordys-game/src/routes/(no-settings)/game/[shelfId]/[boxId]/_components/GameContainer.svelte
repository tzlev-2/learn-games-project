<script lang="ts">
	import { ProgressWidget } from 'learn-booster-kit';
	import { settings } from '$lib/stores/settings.svelte';
	import { language } from '$lib/services/language';
	import { useSession } from '$lib/game/session-context';
	import { correctPrefixLength, removeLastInputCharacter } from '$lib/game/input-model';
	import { getCardImageState } from '$lib/services/assets';
	import ImageDisplay from './ImageDisplay.svelte';
	import WordDisplay from './WordDisplay.svelte';
	import TypingInput from './TypingInput.svelte';
	import VirtualKeyboard from './VirtualKeyboard.svelte';
	import HintButton from './HintButton.svelte';
	import Feedback from './Feedback.svelte';
	import SessionNotices from './SessionNotices.svelte';
	import CompletionScreen from './CompletionScreen.svelte';
	let { onExit, turnsPerReward } = $props<{ onExit: () => void; turnsPerReward: number }>();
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
				rewardEnabled={settings.boosterEnabled && state.winsSinceLastReward > 0 && !state.reward}
			/>
		{:else if current}
			<div class="progress-area">
				{#if settings.boosterEnabled}<ProgressWidget
						value={state.winsSinceLastReward}
						max={turnsPerReward}
						orientation="horizontal"
						label={language.game.progress}
					/>{/if}
				<p aria-label={language.game.roundProgress}>
					<bdi dir="ltr"
						>{state.completedCount}{state.roundRepetitions > 0
							? ` / ${state.queue.length}`
							: ''}</bdi
					>
				</p>
			</div>
			<div id="gameContent">
				<div id="imageSection">
					{#if image?.status === 'ready'}<ImageDisplay
							src={image.url}
							alt={current.targetWord}
							onclick={() => session.dispatch({ type: 'speak-current' })}
							disabled={locked}
						/>{:else}<p>{language.game.loadingImages}</p>{/if}
				</div>
				<div id="controlsSection">
					<WordDisplay
						word={current.targetWord}
						forceShow={state.hint !== null}
						currentIndex={correctPrefixLength(state.typedValue, current.targetWord)}
					/>
					<div id="typingInputSection">
						<TypingInput
							value={state.typedValue}
							disabled={locked}
							error={settings.errorFeedback && state.inputError}
							virtual={settings.virtualKeyboardMode !== 'none'}
							onEdit={edit}
						/>
						{#if settings.wordDisplayMode === 'hidden' && settings.hintEnabled}
							<HintButton
								onClick={() => session.dispatch({ type: 'hint-requested', now: Date.now() })}
								disabled={locked || state.hint !== null}
								until={state.hint ? 0 : state.hintCooldownUntil}
								duration={settings.hintCooldown * 1000}
							/>
						{/if}
					</div>
				</div>
			</div>
			{#if settings.virtualKeyboardMode !== 'none'}
				<VirtualKeyboard
					mode={settings.virtualKeyboardMode}
					targetWord={current.targetWord}
					disabled={locked}
					onKeyPress={(char) => edit(state!.typedValue + char, 'virtual', char)}
					onDelete={() => edit(removeLastInputCharacter(state!.typedValue), 'virtual')}
				/>
			{/if}
		{:else}<p class="notice" role="status">{language.game.preparing}</p>{/if}
		<Feedback show={state.phase === 'feedback'} />
	</div>
{/if}

<style>
	.game-container {
		min-block-size: 100svh;
		padding-block-start: 5rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.progress-area {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-wrap: wrap;
		gap: 1rem;
		padding-inline: 1rem;
	}
	.progress-area p {
		font-size: 1.25rem;
		color: #475569;
	}
	#gameContent {
		flex: 1;
		display: grid;
		grid-template-columns: minmax(180px, 0.8fr) minmax(0, 1.2fr);
		align-items: center;
		gap: clamp(1rem, 3vw, 2rem);
		padding: 1rem;
		max-inline-size: 90rem;
		inline-size: 100%;
		margin-inline: auto;
	}
	#imageSection {
		inline-size: min(100%, 34svh);
		block-size: clamp(180px, 34svh, 340px);
		justify-self: center;
		border-radius: 1rem;
		background: white;
		box-shadow: 0 8px 20px #0002;
	}
	#controlsSection {
		min-inline-size: 0;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	#typingInputSection {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	#typingInputSection :global(input) {
		flex: 1;
		min-inline-size: min(12rem, 100%);
	}
	.notice {
		padding: 1rem;
		margin-inline: auto;
		max-inline-size: 48rem;
		text-align: center;
		color: #9a3412;
		overflow-wrap: anywhere;
	}
	@media (max-width: 600px) {
		#gameContent {
			grid-template-columns: minmax(0, 1fr);
		}
		#imageSection {
			inline-size: min(65vw, 240px);
			block-size: min(65vw, 240px);
		}
	}
	@media (max-height: 500px) and (min-width: 601px) {
		#gameContent {
			align-items: start;
		}
		#imageSection {
			inline-size: 180px;
			block-size: 180px;
		}
	}
</style>

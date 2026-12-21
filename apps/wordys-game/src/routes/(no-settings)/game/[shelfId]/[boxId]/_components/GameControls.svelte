<script lang="ts">
	import { settings } from '$lib/stores/settings.svelte';
	import { useSession } from '$lib/game/session-context';
	import { correctPrefixLength } from '$lib/game/input-model';
	import WordDisplay from './WordDisplay.svelte';
	import TypingInput from './TypingInput.svelte';
	import HintButton from './HintButton.svelte';
	let { locked, onEdit } = $props<{
		locked: boolean;
		onEdit: (
			value: string,
			source: 'paste' | 'physical' | 'composition',
			letter?: string
		) => string;
	}>();
	const session = useSession();
	let state = $derived(session.state);
	let current = $derived(state?.current);
</script>

{#if state && current}
	<div id="controlsSection">
		<WordDisplay
			word={current.targetWord}
			vocalized={state.cards.find((card) => card.id === current?.cardId)?.media?.vocalizedText}
			forceShow={state.hint !== null}
			currentIndex={correctPrefixLength(state.typedValue, current.targetWord)}
		/>
		<div id="typingInputSection">
			<TypingInput
				value={state.typedValue}
				disabled={locked}
				error={settings.errorFeedback && state.inputError}
				virtual={settings.virtualKeyboardMode !== 'none'}
				{onEdit}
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
{/if}

<style>
	#controlsSection {
		min-inline-size: 0;
		min-block-size: 0;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		gap: 8px;
		--input-size: clamp(44px, 7dvh, 64px);
	}
	#typingInputSection {
		display: flex;
		align-items: center;
		min-inline-size: 0;
		gap: 8px;
		padding: 4px;
	}
	#typingInputSection :global(input) {
		flex: 1;
		min-inline-size: 0;
	}
</style>

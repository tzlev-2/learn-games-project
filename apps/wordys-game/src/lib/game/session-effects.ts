import { boosterService, shuffleArray } from 'learn-booster-kit';
import { playFeedbackResult, playInputSoundResult, playWordResult } from '$lib/utils/sound';
import type { SessionCommand, SessionEvent, SessionState } from './session-types';

/** בעלות root על משימות; pause מבטל שמע וטיימרים, אך אוסף מחזק שכבר התחיל. */
/** הקראה שנקטעה בידי הקראה חדשה (הקלדה מהירה) אינה כשל שמע שצריך להודיע עליו. */
function audioFailed(outcome: { isErr(): boolean; error?: unknown }): boolean {
	if (!outcome.isErr()) return false;
	const error = outcome.error as { kind?: string } | undefined;
	return error?.kind !== 'cancelled';
}

export function createSessionEffects(
	getState: () => SessionState | null,
	dispatch: (event: SessionEvent) => void
) {
	let abort = new AbortController();
	const timers = new Set<ReturnType<typeof setTimeout>>();
	const rewards = new Map<string, { settled: boolean; failed: boolean }>();
	let disposed = false;
	const current = (generation: number) =>
		!disposed &&
		!abort.signal.aborted &&
		getState()?.generation === generation &&
		getState()?.phase !== 'paused';

	function cancel() {
		abort.abort();
		abort = new AbortController();
		for (const timer of timers) clearTimeout(timer);
		timers.clear();
		for (const id of rewards.keys()) if (id !== getState()?.reward?.id) rewards.delete(id);
	}
	function collectReward() {
		const state = getState();
		if (!state || state.phase !== 'reward' || !state.reward) return;
		const outcome = rewards.get(state.reward.id);
		if (!outcome?.settled) return;
		rewards.delete(state.reward.id);
		dispatch({
			type: 'reward-settled',
			generation: state.generation,
			rewardId: state.reward.id,
			failed: outcome.failed
		});
	}
	function media(id: string) {
		return getState()?.cards.find((card) => card.id === id)?.media;
	}
	async function run(command: SessionCommand) {
		if (disposed) return;
		switch (command.type) {
			case 'cancel-effects':
				cancel();
				return;
			case 'prepare-round':
				dispatch({
					type: 'round-prepared',
					generation: command.generation,
					order: shuffleArray([...command.occurrences])
				});
				return;
			case 'choose-card': {
				const card = shuffleArray([...command.cards])[0];
				if (card)
					dispatch({ type: 'choice-prepared', generation: command.generation, cardId: card.id });
				return;
			}
			case 'schedule-hint': {
				const schedule = () => {
					const timer = setTimeout(
						() => {
							timers.delete(timer);
							if (!current(command.generation)) return;
							if (Date.now() < command.until) {
								schedule();
								return;
							}
							dispatch({
								type: 'hint-expired',
								generation: command.generation,
								occurrenceId: command.occurrenceId,
								effectId: command.effectId
							});
						},
						Math.min(2_147_483_647, Math.max(0, command.until - Date.now()))
					);
					timers.add(timer);
				};
				schedule();
				return;
			}
			case 'reward': {
				if (rewards.has(command.rewardId)) return;
				rewards.set(command.rewardId, { settled: false, failed: false });
				let failed = false;
				try {
					const result = await boosterService.triggerRewardResult();
					failed = result.isErr();
					if (result.isErr()) console.warn('[wordys] reward failed', result.error);
				} catch (cause) {
					failed = true;
					console.warn('[wordys] reward failed unexpectedly', cause);
				}
				if (disposed) return;
				if (getState()?.reward?.id !== command.rewardId) {
					rewards.delete(command.rewardId);
					return;
				}
				rewards.set(command.rewardId, { settled: true, failed });
				collectReward();
				return;
			}
			case 'feedback': {
				const signal = abort.signal;
				const outcome = await playFeedbackResult(
					command.occurrence,
					signal,
					media(command.occurrence.cardId)
				);
				if (!current(command.generation) || signal.aborted) return;
				dispatch({
					type: 'feedback-settled',
					generation: command.generation,
					effectId: command.effectId,
					occurrenceId: command.occurrence.occurrenceId,
					failed: audioFailed(outcome)
				});
				return;
			}
			case 'speak': {
				const signal = abort.signal;
				const outcome = await playWordResult(
					command.occurrence,
					signal,
					media(command.occurrence.cardId)
				);
				if (audioFailed(outcome) && current(command.generation) && !signal.aborted)
					dispatch({ type: 'audio-failed', generation: command.generation });
				return;
			}
			case 'sound': {
				const signal = abort.signal;
				const outcome = await playInputSoundResult(
					command.sound,
					command.letter,
					signal,
					!!media(getState()?.current?.cardId ?? '')
				);
				if (audioFailed(outcome) && current(command.generation) && !signal.aborted)
					dispatch({ type: 'audio-failed', generation: command.generation });
			}
		}
	}
	return {
		run,
		collectReward,
		dispose() {
			disposed = true;
			cancel();
			rewards.clear();
		}
	};
}

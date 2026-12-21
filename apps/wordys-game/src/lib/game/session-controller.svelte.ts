import { err, ok, getActiveProfile, type Result } from 'learn-booster-kit';
import {
	createSession,
	transition,
	type SessionCard,
	type SessionContentError,
	type SessionEvent,
	type SessionPolicy,
	type SessionState
} from './session';
import type { EventSink } from 'learning-kit/tracker';
import { learning } from '../stores/learning';
import { wordEvent, typingStep } from './learning-events';
import { createSessionEffects } from './session-effects';

export interface PracticeSource {
	allowed: () => boolean;
	record: EventSink;
}

/** המעטפת מחילה מעבר לפני הפעלת כל פקודה אסינכרונית. */
export function createSessionController(getPolicy: () => SessionPolicy) {
	let state = $state<SessionState | null>(null);
	let error = $state<SessionContentError | null>(null);
	let lastReturnTarget = $state('/select');
	let serial = 0;
	let hidden = false;
	let source: PracticeSource | undefined;
	let practice: ReturnType<typeof learning.startEventSession> | undefined;
	let activeKey: string | null = null;
	let learnerId: string | undefined;
	const effects = createSessionEffects(() => state, dispatch);

	function dispatch(event: SessionEvent) {
		if (!state) return;
		if (source && event.type !== 'exit' && !source.allowed()) {
			exit();
			return;
		}
		const policy = getPolicy();
		const next = transition(state, event, policy);
		if (event.type === 'restart')
			practice = source ? learning.startEventSession(source.record) : learning.startSession();
		if (!next.diagnostics.length) {
			const signal = wordEvent(state, next.state, event, policy.beginnerMode);
			if (signal?.type === 'word.started') hidden = false;
			const step = typingStep(state, next.state, event, hidden);
			hidden = step.hidden;
			const batch = step.signal ? [step.signal] : [];
			if (batch.length || signal) void practice?.emitBatch(signal ? [...batch, signal] : batch);
		}
		state = next.state;
		for (const command of next.commands) {
			void effects.run(command).catch((cause: unknown) => {
				console.error('[wordys] unexpected effect failure', cause);
				if ('generation' in command && state?.generation !== command.generation) return;
				if (command.type === 'feedback')
					dispatch({
						type: 'feedback-settled',
						generation: command.generation,
						occurrenceId: command.occurrence.occurrenceId,
						effectId: command.effectId,
						failed: true
					});
				else if (command.type === 'reward' && state)
					dispatch({
						type: 'reward-settled',
						generation: state.generation,
						rewardId: command.rewardId,
						failed: true
					});
			});
		}
	}
	function exit() {
		dispatch({ type: 'exit' });
		practice = undefined;
		source = undefined;
		if (state) state = { ...state, typedValue: '', cards: [] };
	}
	function enter(
		key: string,
		cards: readonly SessionCard[],
		origin?: PracticeSource
	): Result<void, SessionContentError> {
		if (origin && !origin.allowed()) return err({ kind: 'invalid-content' });
		const profileId = origin ? undefined : getActiveProfile()?.id;
		if (
			source === origin &&
			activeKey === key &&
			learnerId === profileId &&
			state &&
			state.phase !== 'idle'
		) {
			dispatch({ type: 'content-reconciled', cards });
			dispatch({ type: 'resume' });
			effects.collectReward();
			return ok(undefined);
		}
		const created = createSession(cards, `${key}:${++serial}`);
		if (created.isErr()) {
			error = created.error;
			return err(error);
		}
		// דור רציף ומזהה instance נפרד מונעים התנגשות מול callbacks מסשן קודם.
		source = origin;
		activeKey = key;
		learnerId = profileId;
		state = { ...created.value, generation: (state?.generation ?? 0) + 1 };
		error = null;
		dispatch({ type: 'restart' });
		return ok(undefined);
	}
	return {
		enter,
		dispatch,
		get state() {
			return state;
		},
		get policy() {
			return getPolicy();
		},
		get error() {
			return error;
		},
		get lastReturnTarget() {
			return lastReturnTarget;
		},
		rememberReturn(target: string) {
			lastReturnTarget = target;
		},
		pause() {
			dispatch({ type: 'pause' });
		},
		exit,
		dispose: effects.dispose
	};
}
export type SessionController = ReturnType<typeof createSessionController>;

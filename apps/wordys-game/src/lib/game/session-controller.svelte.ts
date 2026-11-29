import { err, ok, type Result } from 'learn-booster-kit';
import {
	createSession,
	transition,
	type SessionCard,
	type SessionContentError,
	type SessionEvent,
	type SessionPolicy,
	type SessionState
} from './session';
import { createSessionEffects } from './session-effects';

/** המעטפת מחילה מעבר לפני הפעלת כל פקודה אסינכרונית. */
export function createSessionController(getPolicy: () => SessionPolicy) {
	let state = $state<SessionState | null>(null);
	let error = $state<SessionContentError | null>(null);
	let lastReturnTarget = $state('/select');
	let serial = 0;
	let activeKey: string | null = null;
	const effects = createSessionEffects(() => state, dispatch);

	function dispatch(event: SessionEvent) {
		if (!state) return;
		const next = transition(state, event, getPolicy());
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
	function enter(key: string, cards: readonly SessionCard[]): Result<void, SessionContentError> {
		if (activeKey === key && state && state.phase !== 'idle') {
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
		activeKey = key;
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
		exit() {
			dispatch({ type: 'exit' });
		},
		dispose: effects.dispose
	};
}
export type SessionController = ReturnType<typeof createSessionController>;

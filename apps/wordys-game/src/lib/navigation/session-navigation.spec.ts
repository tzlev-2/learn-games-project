import { describe, it, expect } from 'vitest';
import {
	createSession,
	transition,
	type SessionEvent,
	type SessionPolicy
} from '$lib/game/session';
import { createSessionNavigation, type SessionNavigator } from './session-navigation';

const policy: SessionPolicy = {
	beginnerMode: false,
	errorFeedback: true,
	cardRepetitions: 2,
	autoBoosterLoop: false,
	boosterEnabled: false,
	turnsPerReward: 3,
	hintEnabled: true,
	hintDuration: 500,
	hintCooldown: 0,
	speakLetters: false
};
function deferred() {
	let resolve!: () => void;
	let reject!: (cause: unknown) => void;
	const promise = new Promise<void>((success, failure) => {
		resolve = success;
		reject = failure;
	});
	return { promise, resolve, reject };
}
function activeSession() {
	const created = createSession([{ id: 'card', word: 'בית', contentRevision: '1' }], 'navigation');
	if (created.isErr()) throw new Error(created.error.kind);
	let state = created.value;
	function dispatch(event: SessionEvent) {
		const next = transition(state, event, policy);
		state = next.state;
		for (const command of next.commands)
			if (command.type === 'prepare-round')
				dispatch({
					type: 'round-prepared',
					generation: state.generation,
					order: command.occurrences
				});
	}
	dispatch({ type: 'restart' });
	dispatch({
		type: 'edit',
		generation: state.generation,
		occurrenceId: state.current!.occurrenceId,
		value: 'בית',
		source: 'physical',
		now: 1
	});
	dispatch({
		type: 'feedback-settled',
		generation: state.generation,
		occurrenceId: state.current!.occurrenceId,
		effectId: state.pendingEffectId!,
		failed: false
	});
	dispatch({
		type: 'edit',
		generation: state.generation,
		occurrenceId: state.current!.occurrenceId,
		value: 'ב',
		source: 'physical',
		now: 2
	});
	const session: SessionNavigator = {
		get state() {
			return state;
		},
		dispatch,
		pause() {
			dispatch({ type: 'pause' });
		}
	};
	return session;
}
function expectProgress(session: SessionNavigator) {
	expect(session.state).toMatchObject({
		typedValue: 'ב',
		completedCount: 1,
		winsSinceLastReward: 1
	});
}

describe('navigation failure preserves the active session A07', () => {
	it('keeps exit snapshot while goto is pending and after rejection', async () => {
		const session = activeSession();
		const before = session.state;
		const route = deferred();
		const navigation = createSessionNavigation(session, () => route.promise);
		const result = navigation.go('/select');
		expect(session.state).toBe(before);
		route.reject(new Error('goto failed'));
		expect((await result)._unsafeUnwrapErr()).toEqual({ kind: 'failed' });
		expect(session.state).toBe(before);
		expectProgress(session);
	});
	it('leaves successful exit cleanup to the completed afterNavigate callback', async () => {
		const session = activeSession();
		const before = session.state;
		const route = deferred();
		const navigation = createSessionNavigation(session, () => route.promise);
		const result = navigation.go('/select');
		expect(session.state).toBe(before);
		route.resolve();
		expect((await result).isOk()).toBe(true);
		expect(session.state).toBe(before);
		session.dispatch({ type: 'exit' });
		expect(session.state?.phase).toBe('idle');
	});
	it('resumes failed admin entry without losing input, occurrence or counts', async () => {
		const session = activeSession();
		const current = session.state?.current;
		const route = deferred();
		const navigation = createSessionNavigation(session, () => route.promise);
		const result = navigation.go('/admin/settings', { pause: true });
		expect(session.state?.phase).toBe('paused');
		// beforeNavigate עלול להשהות שוב; pause חייב להישאר idempotent.
		session.pause();
		route.reject(new Error('goto failed'));
		expect((await result).isErr()).toBe(true);
		expect(session.state?.phase).toBe('answering');
		expect(session.state?.current).toEqual(current);
		expectProgress(session);
	});
	it('also resumes when beforeNavigate alone paused before goto failed', async () => {
		const session = activeSession();
		const navigation = createSessionNavigation(session, async () => {
			session.pause();
			throw new Error('goto failed after beforeNavigate');
		});
		expect((await navigation.go('/admin/settings')).isErr()).toBe(true);
		expect(session.state?.phase).toBe('answering');
		expectProgress(session);
	});
	it('keeps an already paused admin snapshot when returning to the game fails', async () => {
		const session = activeSession();
		session.pause();
		const before = session.state;
		const navigation = createSessionNavigation(session, async () => {
			throw new Error('goto failed');
		});
		expect((await navigation.go('/game/shelf/box?cards=card')).isErr()).toBe(true);
		expect(session.state).toBe(before);
		expect(session.state?.phase).toBe('paused');
		expectProgress(session);
	});
	it('ignores stale rejection and recovers only after the latest failed attempt', async () => {
		const session = activeSession();
		const first = deferred();
		const second = deferred();
		let count = 0;
		const navigation = createSessionNavigation(session, () =>
			++count === 1 ? first.promise : second.promise
		);
		const firstResult = navigation.go('/admin/settings', { pause: true });
		const secondResult = navigation.go('/admin/shelves', { pause: true });
		first.reject(new Error('superseded goto'));
		expect((await firstResult)._unsafeUnwrapErr()).toEqual({ kind: 'superseded' });
		expect(session.state?.phase).toBe('paused');
		second.reject(new Error('latest goto failed'));
		expect((await secondResult).isErr()).toBe(true);
		expect(session.state?.phase).toBe('answering');
		expectProgress(session);
	});
	it('does not resume a session whose generation changed while goto was pending', async () => {
		const session = activeSession();
		const route = deferred();
		const navigation = createSessionNavigation(session, () => route.promise);
		const result = navigation.go('/admin/settings', { pause: true });
		session.dispatch({ type: 'resume' });
		session.pause();
		const before = session.state;
		route.reject(new Error('old goto failed'));
		expect((await result).isErr()).toBe(true);
		expect(session.state).toBe(before);
		expect(session.state?.phase).toBe('paused');
	});
	it('disposes pending recovery with the root lifecycle', async () => {
		const session = activeSession();
		const route = deferred();
		const navigation = createSessionNavigation(session, () => route.promise);
		const result = navigation.go('/admin/settings', { pause: true });
		navigation.dispose();
		route.reject(new Error('disposed goto'));
		expect((await result)._unsafeUnwrapErr()).toEqual({ kind: 'superseded' });
		expect(session.state?.phase).toBe('paused');
	});
});

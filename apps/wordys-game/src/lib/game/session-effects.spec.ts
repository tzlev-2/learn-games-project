import { describe, it, expect, vi } from 'vitest';
import { ok, err, type Result } from 'learn-booster-kit';
import {
	createSession,
	transition,
	type SessionState,
	type SessionPolicy,
	type SessionEvent
} from './session';
const mocks = vi.hoisted(() => ({
	reward: vi.fn(),
	feedback: vi.fn(),
	word: vi.fn(),
	sound: vi.fn()
}));
vi.mock('learn-booster-kit', async (importOriginal) => ({
	...(await importOriginal<typeof import('learn-booster-kit')>()),
	boosterService: { triggerRewardResult: mocks.reward }
}));
vi.mock('$lib/utils/sound', () => ({
	playFeedbackResult: mocks.feedback,
	playWordResult: mocks.word,
	playInputSoundResult: mocks.sound
}));
import { createSessionEffects } from './session-effects';
const policy: SessionPolicy = {
	beginnerMode: false,
	errorFeedback: true,
	cardRepetitions: 2,
	autoBoosterLoop: false,
	boosterEnabled: true,
	turnsPerReward: 1,
	hintEnabled: true,
	hintDuration: 500,
	hintCooldown: 0,
	speakLetters: false
};
function running() {
	const made = createSession([{ id: 'a', word: 'א', contentRevision: '1' }], 'qa')._unsafeUnwrap();
	const start = transition(made, { type: 'restart' }, policy);
	return transition(
		start.state,
		{ type: 'round-prepared', generation: start.state.generation, order: start.state.queue },
		policy
	).state;
}
function deferred<T>() {
	let resolve!: (value: T) => void;
	const promise = new Promise<T>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}
describe('root task ownership A02/A06', () => {
	it.each([false, true])(
		'collects reward during pause without launching it again (failed=%s)',
		async (failed) => {
			const task = deferred<Result<unknown, unknown>>();
			mocks.reward.mockReset().mockReturnValue(task.promise);
			let state: SessionState = running();
			const dispatch = (event: SessionEvent) => {
				state = transition(state, event, policy).state;
			};
			dispatch({
				type: 'edit',
				generation: state.generation,
				occurrenceId: state.current!.occurrenceId,
				value: 'א',
				source: 'virtual',
				now: 0
			});
			dispatch({
				type: 'feedback-settled',
				generation: state.generation,
				effectId: state.pendingEffectId!,
				occurrenceId: state.current!.occurrenceId,
				failed: false
			});
			const effects = createSessionEffects(() => state, dispatch);
			const id = state.reward!.id;
			const promise = effects.run({ type: 'reward', rewardId: id });
			dispatch({ type: 'pause' });
			task.resolve(failed ? err({ kind: 'media' }) : ok({ reason: 'closed' }));
			await promise;
			expect(state.phase).toBe('paused');
			expect(state.winsSinceLastReward).toBe(1);
			dispatch({ type: 'resume' });
			effects.collectReward();
			effects.collectReward();
			expect(mocks.reward).toHaveBeenCalledTimes(1);
			expect(state.phase).toBe('answering');
			expect(state.rewardError).toBe(failed);
			expect(state.winsSinceLastReward).toBe(failed ? 1 : 0);
			effects.dispose();
		}
	);
	it('ignores late feedback after cancellation and restart', async () => {
		const task = deferred<Result<unknown, unknown>>();
		mocks.feedback.mockReturnValue(task.promise);
		let state: SessionState = running();
		const events: SessionEvent[] = [];
		const dispatch = (event: SessionEvent) => {
			events.push(event);
			state = transition(state, event, policy).state;
		};
		const solved = transition(
			state,
			{
				type: 'edit',
				generation: state.generation,
				occurrenceId: state.current!.occurrenceId,
				value: 'א',
				source: 'physical',
				now: 0
			},
			policy
		);
		state = solved.state;
		const command = solved.commands.find((command) => command.type === 'feedback')!;
		const effects = createSessionEffects(() => state, dispatch);
		const promise = effects.run(command);
		dispatch({ type: 'restart' });
		await effects.run({ type: 'cancel-effects' });
		task.resolve(ok({ reason: 'ended' }));
		await promise;
		expect(events.filter((event) => event.type === 'feedback-settled')).toHaveLength(0);
		expect(state.completedCount).toBe(0);
		effects.dispose();
	});
});

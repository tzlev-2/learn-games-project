import { describe, it, expect } from 'vitest';
import {
	createSession,
	transition,
	expandOccurrences,
	deriveProgress,
	reconcileSessionContent,
	type SessionState,
	type SessionPolicy,
	type SessionCard,
	type Transition
} from './session';
const cards: SessionCard[] = [
	{ id: 'chocolate', word: 'שוקולד', contentRevision: '1' },
	{ id: 'tea', word: 'תה', contentRevision: '1' }
];
const policy: SessionPolicy = {
	beginnerMode: false,
	errorFeedback: true,
	cardRepetitions: 2,
	autoBoosterLoop: false,
	boosterEnabled: false,
	turnsPerReward: 3,
	hintEnabled: true,
	hintDuration: 500,
	hintCooldown: 3,
	speakLetters: false
};
function frozen<T>(value: T): T {
	if (value && typeof value === 'object') {
		Object.freeze(value);
		for (const child of Object.values(value)) frozen(child);
	}
	return value;
}
function initial(options: Partial<SessionPolicy> = {}, selection = cards): SessionState {
	const created = createSession(selection, 'qa');
	if (created.isErr()) throw new Error(created.error.kind);
	const prepared = transition(created.value, { type: 'restart' }, { ...policy, ...options });
	return prepare(prepared, { ...policy, ...options });
}
function prepare(next: Transition, activePolicy: SessionPolicy) {
	const command = next.commands.find(
		(command) => command.type === 'prepare-round' || command.type === 'choose-card'
	);
	if (command?.type === 'prepare-round')
		return transition(
			next.state,
			{ type: 'round-prepared', generation: next.state.generation, order: command.occurrences },
			activePolicy
		).state;
	if (command?.type === 'choose-card')
		return transition(
			next.state,
			{ type: 'choice-prepared', generation: next.state.generation, cardId: command.cards[0].id },
			activePolicy
		).state;
	return next.state;
}
function complete(state: SessionState, activePolicy = policy): Transition {
	return transition(
		state,
		{
			type: 'edit',
			generation: state.generation,
			occurrenceId: state.current!.occurrenceId,
			value: state.current!.targetWord,
			source: 'physical',
			now: 100
		},
		activePolicy
	);
}
function feedback(state: SessionState, activePolicy = policy): Transition {
	return transition(
		state,
		{
			type: 'feedback-settled',
			generation: state.generation,
			effectId: state.pendingEffectId!,
			occurrenceId: state.current!.occurrenceId,
			failed: false
		},
		activePolicy
	);
}
function reward(state: SessionState, failed = false, activePolicy = policy): Transition {
	return transition(
		state,
		{ type: 'reward-settled', generation: state.generation, rewardId: state.reward!.id, failed },
		activePolicy
	);
}

describe('session invariants A01–A04', () => {
	it('replays frozen inputs and counts completion before any effects', () => {
		const state = frozen(initial({}, [cards[0]]));
		const before = JSON.stringify(state);
		const first = complete(state);
		expect(first).toEqual(complete(state));
		expect(JSON.stringify(state)).toBe(before);
		expect(first.state.phase).toBe('feedback');
		expect(first.state.completedCount).toBe(1);
		expect(first.state.winsSinceLastReward).toBe(1);
		const editAgain = transition(
			first.state,
			{
				type: 'edit',
				generation: first.state.generation,
				occurrenceId: state.current!.occurrenceId,
				value: 'שוקול',
				source: 'virtual',
				now: 125
			},
			policy
		);
		expect(editAgain.state).toBe(first.state);
		expect(editAgain.commands).toEqual([]);
		const next = feedback(first.state);
		expect(next.state.current?.cardId).toBe('chocolate');
		expect(next.state.current?.occurrenceId).not.toBe(state.current?.occurrenceId);
		expect(feedback(first.state).state).toEqual(next.state);
		const duplicate = transition(
			next.state,
			{
				type: 'feedback-settled',
				generation: first.state.generation,
				effectId: first.state.pendingEffectId!,
				occurrenceId: first.state.current!.occurrenceId,
				failed: false
			},
			policy
		);
		expect(duplicate.state).toBe(next.state);
	});
	it('discards callbacks from restart, exit and pause generations', () => {
		const solved = complete(initial()).state;
		for (const event of [{ type: 'restart' }, { type: 'exit' }, { type: 'pause' }] as const) {
			const next = transition(solved, event, policy).state;
			const stale = transition(
				next,
				{
					type: 'feedback-settled',
					generation: solved.generation,
					occurrenceId: solved.current!.occurrenceId,
					effectId: solved.pendingEffectId!,
					failed: false
				},
				policy
			);
			expect(stale.state).toBe(next);
		}
	});
	it('allows hint input and completion cancels its timer permanently', () => {
		const start = initial({}, [cards[0]]);
		const hint = transition(start, { type: 'hint-requested', now: 100 }, policy);
		const solved = complete(hint.state);
		expect(solved.state.hint).toBeNull();
		expect(solved.commands[0].type).toBe('cancel-effects');
		const expired = transition(
			solved.state,
			{
				type: 'hint-expired',
				generation: start.generation,
				occurrenceId: start.current!.occurrenceId,
				effectId: hint.state.hint!.id
			},
			policy
		);
		expect(expired.state).toBe(solved.state);
	});
	it('resumes accepted feedback without counting or replaying audio', () => {
		const solved = complete(initial()).state;
		const paused = transition(solved, { type: 'pause' }, policy).state;
		const resumed = transition(paused, { type: 'resume' }, policy);
		expect(resumed.state.completedCount).toBe(1);
		expect(resumed.state.winsSinceLastReward).toBe(1);
		expect(resumed.state.phase).toBe('answering');
		expect(resumed.commands.some((command) => command.type === 'feedback')).toBe(false);
	});
	it.each([1, 2, 3])(
		'uses kit threshold %i in finite and bounded continuous sessions',
		(threshold) => {
			for (const repetitions of [0, 10]) {
				const activePolicy = {
					...policy,
					boosterEnabled: true,
					cardRepetitions: repetitions,
					turnsPerReward: threshold
				};
				let state = initial(activePolicy);
				let rewards = 0;
				for (let index = 0; index < 12; index++) {
					state = complete(state, activePolicy).state;
					let next = feedback(state, activePolicy);
					if (next.state.phase === 'reward') {
						rewards++;
						next = reward(next.state, false, activePolicy);
					}
					state = prepare(next, activePolicy);
					expect(deriveProgress(state, activePolicy).max).toBe(threshold);
					if (repetitions === 0) expect(state.queue).toHaveLength(0);
				}
				expect(rewards).toBe(Math.floor(12 / threshold));
			}
		}
	);
	it('does not reward early at the end, and consumes a manual remainder once', () => {
		const activePolicy = { ...policy, cardRepetitions: 1, boosterEnabled: true, turnsPerReward: 3 };
		const finished = feedback(
			complete(initial(activePolicy, [cards[0]]), activePolicy).state,
			activePolicy
		);
		expect(finished.state.phase).toBe('completed');
		expect(finished.commands).toEqual([]);
		expect(deriveProgress(finished.state, activePolicy).manualReward).toBe(true);
		const manual = transition(finished.state, { type: 'manual-reward' }, activePolicy);
		expect(transition(manual.state, { type: 'manual-reward' }, activePolicy).commands).toEqual([]);
		const done = reward(manual.state, false, activePolicy);
		expect(done.state.winsSinceLastReward).toBe(0);
		expect(transition(done.state, { type: 'manual-reward' }, activePolicy).commands).toEqual([]);
	});
	it('rewards exactly once at the round boundary and carries loop remainders', () => {
		const activePolicy = {
			...policy,
			cardRepetitions: 1,
			boosterEnabled: true,
			turnsPerReward: 2,
			autoBoosterLoop: true
		};
		let state = initial(activePolicy, [cards[0]]);
		state = prepare(feedback(complete(state, activePolicy).state, activePolicy), activePolicy);
		expect(state.round).toBe(2);
		expect(state.winsSinceLastReward).toBe(1);
		const pending = feedback(complete(state, activePolicy).state, activePolicy);
		expect(pending.commands.filter((command) => command.type === 'reward')).toHaveLength(1);
		state = prepare(reward(pending.state, false, activePolicy), activePolicy);
		expect(state.round).toBe(3);
		expect(state.winsSinceLastReward).toBe(0);
	});
	it('keeps one entitlement after failure and retries only on an explicit action', () => {
		const activePolicy = { ...policy, boosterEnabled: true, turnsPerReward: 1 };
		const pending = feedback(
			complete(initial(activePolicy), activePolicy).state,
			activePolicy
		).state;
		const failed = reward(pending, true, activePolicy);
		expect(failed.state.rewardError).toBe(true);
		expect(failed.state.winsSinceLastReward).toBe(1);
		const afterAnother = feedback(complete(failed.state, activePolicy).state, activePolicy);
		expect(afterAnother.commands.some((command) => command.type === 'reward')).toBe(false);
		const retry = transition(afterAnother.state, { type: 'retry-reward' }, activePolicy);
		expect(retry.commands.filter((command) => command.type === 'reward')).toHaveLength(1);
		const settled = reward(retry.state, false, activePolicy);
		expect(settled.state.winsSinceLastReward).toBe(1);
		expect(settled.state.reward).toBeNull();
		expect(reward(retry.state, false, activePolicy).state).toEqual(settled.state);
	});
	it('retains the same running reward across pause and accepts it in the resumed generation', () => {
		const activePolicy = { ...policy, boosterEnabled: true, turnsPerReward: 1 };
		const pending = feedback(
			complete(initial(activePolicy), activePolicy).state,
			activePolicy
		).state;
		const paused = transition(pending, { type: 'pause' }, activePolicy).state;
		expect(reward(paused, false, activePolicy).state).toBe(paused);
		const resumed = transition(paused, { type: 'resume' }, activePolicy);
		expect(resumed.state.reward?.id).toBe(pending.reward?.id);
		expect(resumed.commands).toEqual([]);
		expect(reward(resumed.state, false, activePolicy).state.phase).toBe('answering');
	});
	it('keeps the round snapshot and resets only edited or removed current input', () => {
		const state = initial({}, cards);
		const partial = transition(
			state,
			{
				type: 'edit',
				generation: state.generation,
				occurrenceId: state.current!.occurrenceId,
				value: 'שו',
				now: 0,
				source: 'physical'
			},
			policy
		).state;
		const paused = transition(partial, { type: 'pause' }, policy).state;
		const changedPolicy = { ...policy, cardRepetitions: 10 };
		expect(transition(paused, { type: 'resume' }, changedPolicy).state.typedValue).toBe('שו');
		expect(transition(paused, { type: 'resume' }, changedPolicy).state.queue).toHaveLength(4);
		const edit = reconcileSessionContent(frozen(paused), [
			{ ...cards[0], word: 'קקאו', contentRevision: '2' },
			cards[1]
		]);
		expect(edit.isOk() && edit.value.typedValue).toBe('');
		const removed = reconcileSessionContent(paused, [cards[1]]);
		expect(removed.isOk() && removed.value.current?.cardId).toBe('tea');
		expect(removed.isOk() && removed.value.completedCount).toBe(0);
	});
	it('creates distinct occurrences without mutating the supplied cards', () => {
		const queue = expandOccurrences(frozen(cards), 2, 1);
		expect(new Set(queue.map((item) => item.occurrenceId)).size).toBe(4);
		expect(createSession([], 'empty').isErr()).toBe(true);
	});
});

describe('resume policy boundaries A02/A04/A07', () => {
	it('evaluates a lowered threshold once when returning to a partial answer', () => {
		const disabledPolicy = { ...policy, cardRepetitions: 3 };
		let state = initial(disabledPolicy, [cards[0]]);
		state = feedback(complete(state, disabledPolicy).state, disabledPolicy).state;
		state = transition(
			state,
			{
				type: 'edit',
				generation: state.generation,
				occurrenceId: state.current!.occurrenceId,
				value: 'שו',
				source: 'virtual',
				now: 0
			},
			disabledPolicy
		).state;
		state = transition(state, { type: 'pause' }, disabledPolicy).state;
		const enabledPolicy = { ...disabledPolicy, boosterEnabled: true, turnsPerReward: 1 };
		const resumed = transition(state, { type: 'resume' }, enabledPolicy);
		expect(resumed.commands.filter((command) => command.type === 'reward')).toHaveLength(1);
		const settled = reward(resumed.state, false, enabledPolicy);
		expect(settled.state.typedValue).toBe('שו');
		expect(settled.state.completedCount).toBe(1);
		expect(settled.state.phase).toBe('answering');
	});
	it('keeps continuous state bounded for a long replay', () => {
		const activePolicy = { ...policy, cardRepetitions: 0 };
		let state = initial(activePolicy);
		for (let index = 0; index < 1000; index++)
			state = prepare(feedback(complete(state, activePolicy).state, activePolicy), activePolicy);
		expect(state.completedCount).toBe(1000);
		expect(state.queue).toEqual([]);
		expect(state.cards).toHaveLength(cards.length);
		expect(state.current?.occurrenceId).toContain(':1000:');
	});
});

describe('legacy threshold isolation', () => {
	it('uses kit threshold one even when legacy wordsPerBooster is three', () => {
		const activePolicy = { ...policy, boosterEnabled: true, turnsPerReward: 1, wordsPerBooster: 3 };
		const pending = feedback(complete(initial(activePolicy), activePolicy).state, activePolicy);
		expect(pending.state.phase).toBe('reward');
		expect(pending.commands.filter((command) => command.type === 'reward')).toHaveLength(1);
	});
});

describe('terminal session reconciliation A02/A04/A07', () => {
	it('keeps a completed round closed through admin return and a paused manual reward', () => {
		const activePolicy = { ...policy, cardRepetitions: 1, boosterEnabled: true };
		const first = initial(activePolicy, [cards[0]]);
		const completed = feedback(complete(first, activePolicy).state, activePolicy).state;
		expect(completed.phase).toBe('completed');
		expect(completed.current).toBeNull();
		const paused = frozen(transition(completed, { type: 'pause' }, activePolicy).state);
		const snapshot = JSON.stringify(paused);
		const reconciled = reconcileSessionContent(paused, [cards[0]])._unsafeUnwrap();
		expect(JSON.stringify(paused)).toBe(snapshot);
		const resumed = transition(reconciled, { type: 'resume' }, activePolicy).state;
		expect(resumed).toMatchObject({ phase: 'completed', current: null, completedCount: 1 });
		const staleEdit = transition(
			resumed,
			{
				type: 'edit',
				generation: resumed.generation,
				occurrenceId: first.current!.occurrenceId,
				value: first.current!.targetWord,
				source: 'physical',
				now: 200
			},
			activePolicy
		);
		expect(staleEdit.state).toBe(resumed);
		expect(staleEdit.commands).toEqual([]);
		const pending = transition(resumed, { type: 'manual-reward' }, activePolicy).state;
		const rewardPaused = transition(pending, { type: 'pause' }, activePolicy).state;
		const rewardReconciled = reconcileSessionContent(rewardPaused, [cards[0]])._unsafeUnwrap();
		const rewardResumed = transition(rewardReconciled, { type: 'resume' }, activePolicy);
		expect(rewardResumed.commands).toEqual([]);
		const settled = reward(rewardResumed.state, false, activePolicy).state;
		expect(settled).toMatchObject({
			phase: 'completed',
			current: null,
			completedCount: 1,
			winsSinceLastReward: 0
		});
	});
	it('keeps the last occurrence closed when a retained entitlement succeeds after admin return', () => {
		const activePolicy = { ...policy, cardRepetitions: 1, boosterEnabled: true, turnsPerReward: 1 };
		const first = initial(activePolicy, [cards[0]]);
		const pending = feedback(complete(first, activePolicy).state, activePolicy).state;
		const failed = reward(pending, true, activePolicy).state;
		expect(failed).toMatchObject({ phase: 'completed', current: null, rewardError: true });
		const paused = transition(failed, { type: 'pause' }, activePolicy).state;
		const reconciled = reconcileSessionContent(paused, [cards[0]])._unsafeUnwrap();
		const resumed = transition(reconciled, { type: 'resume' }, activePolicy);
		expect(resumed.commands).toEqual([]);
		const retry = transition(resumed.state, { type: 'retry-reward' }, activePolicy);
		expect(retry.commands.filter((command) => command.type === 'reward')).toHaveLength(1);
		expect(transition(retry.state, { type: 'retry-reward' }, activePolicy).commands).toEqual([]);
		const settled = reward(retry.state, false, activePolicy).state;
		expect(settled).toMatchObject({
			phase: 'completed',
			current: null,
			completedCount: 1,
			winsSinceLastReward: 0,
			reward: null
		});
	});
});

describe('הקראת אותיות מול צליל ההצלחה', () => {
	function type(activePolicy: SessionPolicy, value: string, letter: string) {
		const state = initial(activePolicy);
		const next = transition(
			state,
			{
				type: 'edit',
				generation: state.generation,
				occurrenceId: state.current!.occurrenceId,
				value,
				letter,
				source: 'virtual',
				now: 100
			},
			activePolicy
		);
		return next.commands.find((command) => command.type === 'sound');
	}
	const beginner = { ...policy, beginnerMode: true };

	it('אות נכונה עם הקראה משמיעה רק את שם האות, בלי צליל הצלחה', () => {
		const word = initial(beginner).current!.targetWord;
		const first = Array.from(word)[0];
		expect(type({ ...beginner, speakLetters: true }, first, first)).toMatchObject({
			sound: 'none',
			letter: first
		});
	});
	it('אות נכונה בלי הקראה שומרת את צליל ההצלחה', () => {
		const word = initial(beginner).current!.targetWord;
		const first = Array.from(word)[0];
		expect(type(beginner, first, first)).toMatchObject({ sound: 'letter', letter: undefined });
	});
	it('אות שגויה עם הקראה שומרת את צליל השגיאה ואת שם האות', () => {
		expect(type({ ...policy, speakLetters: true }, 'ז', 'ז')).toMatchObject({
			sound: 'error',
			letter: 'ז'
		});
	});
});

import { wordEvent, typingStep } from './learning-events';
it('tracks mistakes even without sound but omits free input, deletes and stale events', () => {
	const before = initial();
	const edit = {
		type: 'edit' as const,
		generation: before.generation,
		occurrenceId: before.current!.occurrenceId,
		value: 'private-input',
		source: 'physical' as const,
		now: 1
	};
	const apply = (value: string) =>
		transition(before, { ...edit, value }, { ...policy, errorFeedback: false }).state;
	const wrong = apply(edit.value);
	expect(wordEvent(before, wrong, edit, false)).toEqual({
		type: 'word.error',
		data: { word: before.current!.targetWord, beginner: false }
	});
	expect(wordEvent(wrong, before, { ...edit, value: '' }, false)).toBeUndefined();
	expect(wordEvent(before, before, { ...edit, generation: -1 }, false)).toBeUndefined();
	expect(
		wordEvent(before, complete(before).state, { ...edit, value: before.current!.targetWord }, false)
			?.type
	).toBe('word.completed');
});

it('records blocked attempts, replacement, deletion and paste without retaining filtered text', () => {
	const start = initial({}, [{ id: 'm', word: 'מים', contentRevision: '1' }]);
	function edit(
		previous: string,
		value: string,
		beginnerMode = false,
		hidden = false,
		paste = false
	) {
		const before = { ...start, typedValue: previous };
		const event = {
			type: 'edit' as const,
			generation: before.generation,
			occurrenceId: before.current!.occurrenceId,
			value,
			source: paste ? ('paste' as const) : ('virtual' as const),
			now: 100
		};
		const after = transition(before, event, { ...policy, beginnerMode }).state;
		return typingStep(before, after, event, hidden);
	}
	expect(edit('מ', 'מט', true).signal?.data).toMatchObject({
		added: 'ט',
		removed: '',
		position: 2,
		errorAt: 2,
		blocked: true
	});
	expect(edit('מטם', 'מים').signal?.data).toMatchObject({
		added: 'י',
		removed: 'ט',
		position: 2,
		errorAt: 0,
		blocked: false
	});
	expect(edit('מט', 'מ').signal?.data).toMatchObject({ added: '', removed: 'ט' });
	expect(edit('', 'מים', false, false, true).signal?.data).toMatchObject({ source: 'paste' });
	expect(edit('', 'פרטי', false, false, true).hidden).toBe(true);
	expect(edit('פרטי', 'פ', false, true).signal?.data).toEqual({ word: 'מים' });
	expect(edit('פ', '', false, true).hidden).toBe(false);
	expect(edit('', '12345').signal?.type).toBe('word.filtered');
	expect(edit('', 'מ'.repeat(100)).signal?.type).toBe('word.filtered');
	expect(edit('מ', 'מ').signal).toBeUndefined();
});

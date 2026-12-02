import { err, ok, type Result } from 'learn-booster-kit';
import { evaluateInput } from './input-model';
import type {
	Occurrence,
	SessionCard,
	SessionCommand,
	SessionContentError,
	SessionEvent,
	SessionPolicy,
	SessionState,
	Transition
} from './session-types';
export type * from './session-types';

const result = (
	state: SessionState,
	commands: SessionCommand[] = [],
	diagnostics: string[] = []
): Transition => ({ state, commands, diagnostics });
const stale = (state: SessionState): Transition => result(state, [], ['stale-or-duplicate']);

/** קלט שכבר אומת בגבול התוכן; אין בחירה ריקה או מזהים כפולים. */
export function createSession(
	cards: readonly SessionCard[],
	key: string
): Result<SessionState, SessionContentError> {
	if (!cards.length) return err({ kind: 'empty-selection' });
	if (
		new Set(cards.map((card) => card.id)).size !== cards.length ||
		cards.some((card) => !card.word.trim())
	)
		return err({ kind: 'invalid-content' });
	return ok({
		key,
		generation: 0,
		phase: 'idle',
		resumePhase: 'idle',
		cards: cards.map((card) => ({ ...card })),
		queue: [],
		current: null,
		cursor: 0,
		round: 0,
		roundRepetitions: 1,
		roundLoop: false,
		nextOrdinal: 0,
		completedCount: 0,
		winsSinceLastReward: 0,
		typedValue: '',
		inputError: false,
		effectSequence: 0,
		pendingEffectId: null,
		reward: null,
		rewardError: false,
		audioError: false,
		hint: null,
		hintCooldownUntil: 0
	});
}

/** מופע נפרד לכל חזרה; הסדר האקראי יוחלט במעטפת. */
export function expandOccurrences(
	cards: readonly SessionCard[],
	repetitions: number,
	round: number
): Occurrence[] {
	return Array.from({ length: repetitions }, (_, repetition) =>
		cards.map((card, index) => ({
			occurrenceId: `${round}:${repetition * cards.length + index}:${card.id}`,
			cardId: card.id,
			targetWord: card.word,
			contentRevision: card.contentRevision
		}))
	).flat();
}

function prepareRound(state: SessionState, policy: SessionPolicy): Transition {
	if (!state.cards.length)
		return result({ ...state, phase: 'completed', current: null, queue: [] });
	const next = {
		...state,
		phase: 'preparing' as const,
		round: state.round + 1,
		roundRepetitions: policy.cardRepetitions,
		roundLoop: policy.autoBoosterLoop,
		cursor: 0,
		current: null,
		typedValue: '',
		completedCount: 0,
		inputError: false,
		pendingEffectId: null,
		hint: null,
		hintCooldownUntil: 0
	};
	const queue = expandOccurrences(next.cards, next.roundRepetitions, next.round);
	return result({ ...next, queue }, [
		{ type: 'cancel-effects' },
		next.roundRepetitions === 0
			? { type: 'choose-card', generation: next.generation, cards: next.cards }
			: { type: 'prepare-round', generation: next.generation, occurrences: queue }
	]);
}

function advance(state: SessionState, policy: SessionPolicy): Transition {
	const next = {
		...state,
		typedValue: '',
		inputError: false,
		pendingEffectId: null,
		hint: null,
		hintCooldownUntil: 0
	};
	if (state.roundRepetitions === 0 && state.cards.length)
		return result({ ...next, phase: 'preparing', current: null }, [
			{ type: 'choose-card', generation: next.generation, cards: next.cards }
		]);
	const current = state.queue[state.cursor + 1];
	if (current) return result({ ...next, phase: 'answering', cursor: state.cursor + 1, current });
	if (state.roundLoop && state.cards.length) return prepareRound(next, policy);
	return result({ ...next, phase: 'completed', current: null });
}

function startReward(state: SessionState, amount: number, after: 'advance' | 'stay'): Transition {
	const effectSequence = state.effectSequence + 1;
	const id = `${state.key}:${state.generation}:reward:${effectSequence}`;
	return result(
		{
			...state,
			phase: 'reward',
			effectSequence,
			rewardError: false,
			pendingEffectId: null,
			reward: { id, amount, status: 'running', after }
		},
		[{ type: 'reward', rewardId: id }]
	);
}

function afterFeedback(state: SessionState, policy: SessionPolicy): Transition {
	if (policy.boosterEnabled && !state.reward && state.winsSinceLastReward >= policy.turnsPerReward)
		return startReward(state, policy.turnsPerReward, 'advance');
	return advance(state, policy);
}

/** התאמת תוכן מחזירה מועמד חדש ושומרת אישור הצלחה שכבר התקבל. */
export function reconcileSessionContent(
	state: SessionState,
	cards: readonly SessionCard[]
): Result<SessionState, SessionContentError> {
	if (
		new Set(cards.map((card) => card.id)).size !== cards.length ||
		cards.some((card) => !card.word.trim())
	)
		return err({ kind: 'invalid-content' });
	const phase = state.phase === 'paused' ? state.resumePhase : state.phase;
	const approved =
		phase === 'feedback' || (phase === 'reward' && state.reward?.after === 'advance');
	const queue = state.queue.flatMap((occurrence, index) => {
		if (index < state.cursor || (index === state.cursor && approved)) return [{ ...occurrence }];
		const card = cards.find((item) => item.id === occurrence.cardId);
		return card
			? [{ ...occurrence, targetWord: card.word, contentRevision: card.contentRevision }]
			: [];
	});
	// סיום סבב אינו מופע שממתין בתור: חזרה מהניהול לא מחיה את הכרטיס האחרון.
	const terminal =
		state.current === null &&
		(phase === 'completed' || (phase === 'reward' && state.reward?.after === 'stay'));
	let current = terminal
		? null
		: state.roundRepetitions === 0
			? state.current
			: (queue[state.cursor] ?? null);
	if (state.roundRepetitions === 0 && current && !approved) {
		const card = cards.find((item) => item.id === current?.cardId);
		current = card
			? { ...current, targetWord: card.word, contentRevision: card.contentRevision }
			: null;
	}
	const changed =
		current?.occurrenceId !== state.current?.occurrenceId ||
		current?.targetWord !== state.current?.targetWord;
	const missing = phase === 'answering' && !current;
	return ok({
		...state,
		cards: cards.map((card) => ({ ...card })),
		queue,
		current,
		typedValue: changed && !approved ? '' : state.typedValue,
		inputError: changed ? false : state.inputError,
		...(missing
			? state.phase === 'paused'
				? { resumePhase: 'preparing' as const }
				: { phase: 'preparing' as const }
			: {})
	});
}

/** מעבר סינכרוני: נועל וסופר לפני כל פקודת שמע או מחזק. */
export function transition(
	state: SessionState,
	event: SessionEvent,
	policy: SessionPolicy
): Transition {
	if ('generation' in event && event.generation !== state.generation) return stale(state);
	switch (event.type) {
		case 'restart':
			return prepareRound(
				{
					...state,
					generation: state.generation + 1,
					reward: null,
					rewardError: false,
					audioError: false,
					winsSinceLastReward: 0
				},
				policy
			);
		case 'exit':
			return result(
				{
					...state,
					generation: state.generation + 1,
					phase: 'idle',
					current: null,
					queue: [],
					reward: null,
					pendingEffectId: null,
					hint: null
				},
				[{ type: 'cancel-effects' }]
			);
		case 'pause':
			if (state.phase === 'paused' || state.phase === 'idle') return stale(state);
			return result(
				{
					...state,
					generation: state.generation + 1,
					resumePhase: state.phase,
					phase: 'paused',
					pendingEffectId: null,
					hint: null,
					hintCooldownUntil: 0
				},
				[{ type: 'cancel-effects' }]
			);
		case 'resume': {
			if (state.phase !== 'paused') return stale(state);
			const next = {
				...state,
				phase: state.resumePhase,
				inputError: policy.errorFeedback && state.inputError
			};
			if (next.phase === 'feedback') return afterFeedback(next, policy);
			if (next.phase === 'reward') return result(next);
			if (next.phase === 'preparing') {
				if (next.roundRepetitions === 0)
					return result(
						next,
						next.cards.length
							? [{ type: 'choose-card', generation: next.generation, cards: next.cards }]
							: []
					);
				if (next.current) return result({ ...next, phase: 'answering' });
				if (next.queue.length > next.cursor)
					return result(next, [
						{ type: 'prepare-round', generation: next.generation, occurrences: next.queue }
					]);
				return result({ ...next, phase: 'completed' });
			}
			if (
				(next.phase === 'answering' || next.phase === 'completed') &&
				!next.reward &&
				policy.boosterEnabled &&
				next.winsSinceLastReward >= policy.turnsPerReward
			)
				return startReward(next, policy.turnsPerReward, 'stay');
			return result(next);
		}
		case 'content-reconciled': {
			const reconciled = reconcileSessionContent(state, event.cards);
			return reconciled.isOk()
				? result(reconciled.value)
				: result(state, [], [reconciled.error.kind]);
		}
		case 'round-prepared': {
			if (state.phase !== 'preparing' || state.roundRepetitions === 0) return stale(state);
			const expected = new Map(state.queue.map((item) => [item.occurrenceId, item]));
			if (
				event.order.length !== expected.size ||
				new Set(event.order.map((item) => item.occurrenceId)).size !== expected.size ||
				event.order.some((item) => expected.get(item.occurrenceId)?.targetWord !== item.targetWord)
			)
				return stale(state);
			const queue = event.order.map((item) => ({ ...expected.get(item.occurrenceId)! }));
			return result({
				...state,
				queue,
				phase: queue.length ? 'answering' : 'completed',
				current: queue[state.cursor] ?? null
			});
		}
		case 'choice-prepared': {
			if (state.phase !== 'preparing' || state.roundRepetitions !== 0) return stale(state);
			const card = state.cards.find((item) => item.id === event.cardId);
			if (!card) return stale(state);
			const current = {
				occurrenceId: `${state.round}:${state.nextOrdinal}:${card.id}`,
				cardId: card.id,
				targetWord: card.word,
				contentRevision: card.contentRevision
			};
			return result({
				...state,
				phase: 'answering',
				current,
				queue: [],
				nextOrdinal: state.nextOrdinal + 1
			});
		}
		case 'edit': {
			if (
				state.phase !== 'answering' ||
				!state.current ||
				state.current.occurrenceId !== event.occurrenceId
			)
				return stale(state);
			const input = evaluateInput(state.typedValue, event.value, state.current.targetWord, policy);
			const commands: SessionCommand[] = [];
			if (input.feedback !== 'none' || (policy.speakLetters && event.letter))
				commands.push({
					type: 'sound',
					generation: state.generation,
					// בהקראת אותיות, שם האות מחליף את צליל ההצלחה; צליל שגיאה נשמר.
					sound:
						policy.speakLetters && event.letter && input.feedback === 'letter'
							? 'none'
							: input.feedback,
					letter: policy.speakLetters ? event.letter : undefined
				});
			const next = { ...state, typedValue: input.value, inputError: input.error };
			if (!input.complete) return result(next, commands);
			const effectSequence = state.effectSequence + 1;
			const effectId = `${state.key}:${state.generation}:feedback:${effectSequence}`;
			return result(
				{
					...next,
					phase: 'feedback',
					effectSequence,
					pendingEffectId: effectId,
					completedCount: state.completedCount + 1,
					winsSinceLastReward: state.winsSinceLastReward + 1,
					hint: null,
					hintCooldownUntil: 0
				},
				[
					{ type: 'cancel-effects' },
					{
						type: 'feedback',
						generation: state.generation,
						effectId,
						occurrence: { ...state.current }
					}
				]
			);
		}
		case 'feedback-settled':
			if (
				state.phase !== 'feedback' ||
				state.pendingEffectId !== event.effectId ||
				state.current?.occurrenceId !== event.occurrenceId
			)
				return stale(state);
			return afterFeedback({ ...state, pendingEffectId: null, audioError: event.failed }, policy);
		case 'reward-settled': {
			if (
				state.phase !== 'reward' ||
				state.reward?.id !== event.rewardId ||
				state.reward.status !== 'running'
			)
				return stale(state);
			const next: SessionState = {
				...state,
				reward: event.failed ? { ...state.reward, status: 'failed', after: 'stay' } : null,
				rewardError: event.failed,
				winsSinceLastReward: event.failed
					? state.winsSinceLastReward
					: Math.max(0, state.winsSinceLastReward - state.reward.amount)
			};
			if (state.reward.after === 'advance') return advance(next, policy);
			return result({ ...next, phase: next.current ? 'answering' : 'completed' });
		}
		case 'retry-reward':
			if (
				!policy.boosterEnabled ||
				!state.reward ||
				state.reward.status !== 'failed' ||
				(state.phase !== 'answering' && state.phase !== 'completed')
			)
				return stale(state);
			return startReward(state, state.reward.amount, 'stay');
		case 'manual-reward':
			if (
				state.phase !== 'completed' ||
				!policy.boosterEnabled ||
				state.reward ||
				state.winsSinceLastReward <= 0
			)
				return stale(state);
			return startReward(state, state.winsSinceLastReward, 'stay');
		case 'hint-requested': {
			if (
				state.phase !== 'answering' ||
				!state.current ||
				!policy.hintEnabled ||
				state.hint ||
				event.now < state.hintCooldownUntil
			)
				return stale(state);
			const effectSequence = state.effectSequence + 1;
			const id = `${state.key}:${state.generation}:hint:${effectSequence}`;
			const until = event.now + policy.hintDuration;
			const cooldownUntil = until + policy.hintCooldown * 1000;
			return result(
				{
					...state,
					effectSequence,
					hint: { id, until, cooldownUntil },
					hintCooldownUntil: cooldownUntil
				},
				[
					{ type: 'speak', generation: state.generation, occurrence: { ...state.current } },
					{
						type: 'schedule-hint',
						generation: state.generation,
						occurrenceId: state.current.occurrenceId,
						effectId: id,
						until
					}
				]
			);
		}
		case 'hint-expired':
			if (
				state.phase !== 'answering' ||
				state.current?.occurrenceId !== event.occurrenceId ||
				state.hint?.id !== event.effectId
			)
				return stale(state);
			return result({ ...state, hint: null });
		case 'speak-current':
			return state.current && state.phase === 'answering'
				? result(state, [
						{ type: 'speak', generation: state.generation, occurrence: { ...state.current } }
					])
				: stale(state);
		case 'audio-failed':
			return result({ ...state, audioError: true });
	}
}

export function deriveProgress(state: SessionState, policy: SessionPolicy) {
	return {
		value: state.winsSinceLastReward,
		max: policy.turnsPerReward,
		completed: state.completedCount,
		total: state.roundRepetitions === 0 ? null : state.queue.length,
		manualReward:
			state.phase === 'completed' &&
			policy.boosterEnabled &&
			!state.reward &&
			state.winsSinceLastReward > 0
	};
}

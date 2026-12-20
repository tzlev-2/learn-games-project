import { expect, it } from 'bun:test';
import {
	record,
	summarize,
	sessionProgress,
	reviewQueue,
	planReview,
	prioritize,
	historySchema,
	type Question,
} from '../src';

const target = { id: 'a', display: '\u05d0\u05b7' };
const other = { id: 'i', display: '\u05d0\u05b4' };
const q: Question = {
	id: '1',
	session: 's',
	at: 1,
	target,
	board: [target, other],
	choices: [other],
	voice: true,
};
const empty = { schemaVersion: 4 as const, enabled: true, questions: [] };

it('counts a corrected question once, including the first wrong vowel', () => {
	const first = record(empty, q);
	expect(summarize(first.questions)[0].corrected).toBe(0);
	const last = record(first, { ...q, choices: [other, other, target] });
	expect(summarize(last.questions)[0]).toMatchObject({
		first: 0,
		corrected: 1,
		total: 1,
		mistakes: new Map([[other.display, 1]]),
	});
});
it('keeps vowels, board sizes and automatic prompts separate', () => {
	const rows = summarize([
		q,
		{ ...q, target: other },
		{ ...q, voice: false },
		{ ...q, board: [target] },
	]);
	expect(rows).toHaveLength(4);
	expect(rows[3].first).toBe(1);
});
it('ignores demonstrations and limits the history', () => {
	expect(record({ ...empty, enabled: false }, q).questions).toEqual([]);
	const questions = Array.from({ length: 500 }, (_, i) => ({ ...q, id: String(i) }));
	const result = record({ ...empty, questions }, { ...q, id: '500' });
	expect(result.questions).toHaveLength(500);
	expect(result.questions[0].id).toBe('1');
});

const adaptive = { schemaVersion: 4 as const, enabled: true, adaptive: true, questions: [q] };
const hit = { ...q, choices: [target] };
const third = { id: 'm', display: 'm' };
const board = [other, third];
const deck = [target, ...board];

it('requires two consecutive first attempts under comparable conditions', () => {
	expect(reviewQueue([q, hit, { ...hit, voice: false }, { ...hit, board: deck }])).toHaveLength(1);
	expect(reviewQueue([q, hit, q, hit])).toHaveLength(1);
	expect(reviewQueue([q, hit, hit])).toEqual([]);
	expect(reviewQueue([{ ...q, choices: [other, target] }])).toHaveLength(1);
});
it('rotates pending targets instead of repeating the same one', () => {
	const miss = { ...q, target: other, choices: [target] };
	expect(reviewQueue([q, miss, q]).map((r) => r.target)).toEqual([other, target]);
});
it('respects disabled tracking, legacy data, the teacher selection and context', () => {
	const legacy = { schemaVersion: 4 as const, enabled: true, questions: [q] };
	expect(historySchema.allows(legacy)).toBe(true);
	for (const h of [undefined, legacy, { ...adaptive, enabled: false }]) {
		expect(planReview(h, board, deck, true)).toEqual({ board });
	}
	expect(planReview(adaptive, board, deck, false)).toEqual({ board });
	expect(planReview(adaptive, board, board, true)).toEqual({ board });
	expect(planReview(adaptive, deck, deck, true)).toEqual({ board: deck });
});
it('avoids similar items, keeps the board immutable and never duplicates a target', () => {
	const plan = planReview(adaptive, board, deck, true, (_, card) => card === third);
	expect(plan.board).toEqual([other, target]);
	expect(board).toEqual([other, third]);
	expect(plan.priority).toBe(target.id);
	expect(prioritize(plan.board, 1, plan.priority)).toEqual([target]);
	expect(prioritize(plan.board, 2, plan.priority)).toEqual([target, other]);
	expect(planReview(adaptive, board, deck, true, () => true)).toEqual({ board });
	expect(planReview(adaptive, [target, other], deck, true).board).toEqual([target, other]);
});

import { compareSequence } from '../src';
const phrase = [60, 64, 67].map((pitch, i) => ({ pitch, startMs: i * 600, durationMs: 400 }));
it('scores pitch, spacing and duration separately without counting startup delay', () => {
	expect(
		compareSequence(
			phrase,
			phrase.map((n) => ({ ...n, startMs: n.startMs + 300 })),
			0,
		).correct,
	).toBe(true);
	const result = compareSequence(
		phrase,
		[phrase[0], { ...phrase[1], startMs: 820 }, { ...phrase[2], pitch: 69, durationMs: 80 }],
		100,
	);
	expect(result.correct).toBe(false);
	expect(result.steps[1]).toEqual({ pitch: true, timing: false, duration: true });
	expect(result.steps[2]).toEqual({ pitch: false, timing: true, duration: false });
	expect(compareSequence(phrase, phrase.slice(1), 100).correct).toBe(false);
	expect(compareSequence(phrase, [...phrase, phrase[0]], 100).correct).toBe(false);
});
it('allows a game verdict to override item identity and separates contexts', () => {
	const miss = { ...q, choices: [{ ...target, correct: false }], context: 'timing' };
	const match = { ...q, choices: [{ ...other, correct: true }], context: 'matching' };
	expect(summarize([miss, match]).map((row) => row.first)).toEqual([0, 1]);
	expect(reviewQueue([miss, match, match]).map((row) => row.context)).toEqual(['timing']);
});

it('separates play modes and remaining board sizes in the same session', () => {
	const points = sessionProgress([q, hit, { ...hit, context: 'memory' }, { ...hit, board: [target] }]);
	expect(points.map(p => [p.hits, p.total])).toEqual([[1, 2], [1, 1], [1, 1]]);
});

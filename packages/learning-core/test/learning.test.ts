import { expect, it } from 'bun:test';
import { record, summarize, reviewQueue, planReview, prioritize, historySchema, type Question } from '../src';

const target = { id: 'a', display: '\u05d0\u05b7' };
const other = { id: 'i', display: '\u05d0\u05b4' };
const q: Question = { id: '1', session: 's', at: 1, target, board: [target, other], choices: [other], voice: true };
const empty = { enabled: true, questions: [] };

it('counts a corrected question once, including the first wrong vowel', () => {
	const first = record(empty, q);
	expect(summarize(first.questions)[0].corrected).toBe(0);
	const last = record(first, { ...q, choices: [other, other, target] });
	expect(summarize(last.questions)[0]).toMatchObject({
		first: 0, corrected: 1, total: 1, mistakes: new Map([[other.display, 1]])
	});
});
it('keeps vowels, board sizes and automatic prompts separate', () => {
	const rows = summarize([q, { ...q, target: other }, { ...q, voice: false }, { ...q, board: [target] }]);
	expect(rows).toHaveLength(4);
	expect(rows[3].first).toBe(1);
});
it('ignores demonstrations and limits the history', () => {
	expect(record({ ...empty, enabled: false }, q).questions).toEqual([]);
	const questions = Array.from({ length: 500 }, (_, i) => ({ ...q, id: String(i) }));
	const result = record({ enabled: true, questions }, { ...q, id: '500' });
	expect(result.questions).toHaveLength(500);
	expect(result.questions[0].id).toBe('1');
});

const adaptive = { enabled: true, adaptive: true, questions: [q] };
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
	expect(reviewQueue([q, miss, q]).map(r => r.target)).toEqual([other, target]);
});
it('respects disabled tracking, legacy data, the teacher selection and context', () => {
	const legacy = { enabled: true, questions: [q] };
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

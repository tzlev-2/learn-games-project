import { expect, it } from 'bun:test';
import { puzzle, reading, recall, spelling, typingRows } from '../src';
import type { Signal } from 'learning-core';

const run = (signals: Signal[]) =>
	signals.map((e, i) => ({ ...e, id: String(i), session: 's', at: i * 1000 }));
it('rejects entered digits and records only outcomes in code practice', () => {
	expect(recall.accepts({ type: 'recall.error', data: { guided: false, digit: '5' } })).toBe(false);
	const events = run(
		['recall.error', 'recall.hint', 'recall.completed'].map((type) => ({
			type,
			data: { guided: false },
		})),
	);
	expect(events.every(recall.accepts)).toBe(true);
	expect(recall.measure(events)).toEqual({ errors: 1, hints: 1, completed: 1 });
});
it('counts exposures and reveals without assigning reading accuracy', () => {
	const events = run(
		['reading.shown', 'reading.image', 'reading.reveal', 'reading.shown'].map((type) => ({
			type,
			data: { word: 'test', level: 1 },
		})),
	);
	expect(events.every(reading.accepts)).toBe(true);
	expect(reading.measure(events)).toEqual({ views: 2, unique: 1, images: 1, repeats: 1 });
});
it('does not infer completion from puzzle connections', () => {
	const events = run([
		{ type: 'puzzle.ready', data: { image: 'a', pieces: 4 } },
		{ type: 'puzzle.joined', data: { count: 3 } },
		{ type: 'puzzle.solved', data: { image: 'a', pieces: 4 } },
	]);
	expect(events.every(puzzle.accepts)).toBe(true);
	expect(puzzle.measure(events.slice(0, 2))).toMatchObject({
		joins: 3,
		solved: 0,
		seconds: undefined,
	});
	expect(puzzle.measure(events)).toMatchObject({ joins: 3, solved: 1, seconds: 2 });
});
it('distinguishes starting a word, asking for help and completing it', () => {
	const events = run(
		['word.started', 'word.hint', 'word.error', 'word.completed'].map((type) => ({
			type,
			data: { word: 'test', beginner: true },
		})),
	);
	expect(events.every(spelling.accepts)).toBe(true);
	expect(spelling.measure(events)).toEqual({ started: 1, hints: 1, errors: 1, completed: 1 });
});

it('separates repeated words, hints and corrections without changing legacy scores', () => {
	const data = { word: 'מים', beginner: true };
	const start = { type: 'word.started', data };
	const edit = {
		type: 'word.edit',
		data: {
			word: data.word,
			source: 'virtual',
			position: 1,
			added: 'מ',
			removed: '',
			errorAt: 0,
			blocked: false,
		},
	};
	const wrong = { ...edit, data: { ...edit.data, added: 'ט', blocked: true, errorAt: 1 } };
	const events = run([
		start,
		wrong,
		{ type: 'word.error', data },
		{ type: 'word.hint', data },
		edit,
		start,
		wrong,
		edit,
	]);
	expect(events.every(spelling.accepts)).toBe(true);
	expect(spelling.measure(events)).toEqual({ started: 2, completed: 0, hints: 1, errors: 1 });
	expect(typingRows(events).map((r) => [r.delay, r.correction])).toEqual([
		[1000, undefined],
		[3000, 'withHint'],
		[1000, undefined],
		[1000, 'withoutHint'],
	]);
	const filtered = { type: 'word.filtered', data: { word: data.word } };
	expect(spelling.accepts(filtered)).toBe(true);
	expect(spelling.accepts({ ...filtered, data: { ...filtered.data, raw: 'secret' } })).toBe(false);
	expect(typingRows(run([start, wrong, filtered, edit]))[1]).toMatchObject({
		delay: undefined,
		correction: undefined,
	});
	expect(typingRows(run([wrong, edit]))[1].correction).toBeUndefined();
	expect(spelling.accepts({ ...edit, data: { ...edit.data, raw: 'secret' } })).toBe(false);
});

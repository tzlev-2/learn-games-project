import { expect, it } from 'bun:test';
import { appendEvent, evaluate, type Ledger, type Signal } from 'learning-core';
import { salad, gingim, gingimSignal, journey, music, navigation, answers } from '../src';
const run = (signals: Signal[]) =>
	signals.map((e, i) => ({ ...e, id: String(i), session: 's', at: i * 1000 }));
const task = (actions: (string | number)[]) =>
	run(
		actions.map((a) => ({
			type: 'task.action',
			data: typeof a === 'number' ? { action: 'cut', position: a } : { action: a },
		})),
	);
it('accepts either ingredient order and separates mistakes, hints and accuracy', () => {
	const events = task(['wash', 'cucumber', 'tomato', 'hint', 'wash', 10, 25, 50, 75, 'bowl', 'mix']);
	expect(salad.measure(events)).toEqual({
		done: 6,
		independent: 5,
		skipped: 0,
		hints: 1,
		errors: 1,
		accuracy: 75,
		seconds: 10,
	});
	expect(salad.accepts({ type: 'task.action', data: { action: 'cut', position: 110 } })).toBe(false);
	const result = (threshold: number) =>
		evaluate({ events, thresholds: { accuracy: threshold } }, salad)[0].results.find(
			(r) => r.metric.id === 'accuracy',
		);
	expect(result(80)?.met).toBe(false);
	expect(result(75)?.met).toBe(true);
});
it('does not score missing cuts as perfect or unobserved steps as skips', () => {
	expect(salad.measure(task(['tomato'])).skipped).toBeUndefined();
	expect(salad.measure(task(['tomato', 'cucumber', 'wash', 'skip', 'bowl', 'mix']))).toMatchObject({
		skipped: 1,
		done: 5,
		accuracy: undefined,
	});
});
it('evaluates a simulated trip against independent goals', () => {
	const events = run(journey).map((e) => ({ ...e, at: e.offset }));
	const values = evaluate({ events }, navigation)[0].results;
	expect(values.find((r) => r.metric.id === 'spent')).toMatchObject({ value: 92, met: true });
	expect(values.find((r) => r.metric.id === 'collisions')).toMatchObject({ value: 1, met: false });
	expect(navigation.measure(events)).toMatchObject({
		distance: 117,
		seconds: 451,
		items: 3,
		detours: 1,
	});
});
it('maps only verified trigger pairs and never awards success for an animation', () => {
	expect(gingimSignal('default', 'makeNewTurn')).toBeUndefined();
	expect(gingimSignal('transport', 'makeNewTurn')).toBeUndefined();
	const events = run([
		gingimSignal('tidy_up', 'makeNewTurn')!,
		gingimSignal('touch_go', 'makeNewTurn')!,
		gingimSignal('transport', 'playEndLevelAnimation')!,
	]);
	expect(gingim.measure(events)).toEqual({ tidy_up: 1, touch_go: 1, transport: 1 });
	expect(evaluate({ events }, gingim)[0].results.every((r) => r.met === undefined)).toBe(true);
});
it('keeps pitch separate from rhythm', () => {
	const events = run(
		['note.expected', 'note.played'].flatMap((type) =>
			[60, 64].map((pitch, i) => ({
				type,
				data: { pitch, durationMs: 400, startMs: i * (type === 'note.expected' ? 600 : 200) },
			})),
		),
	);
	expect(music(100).measure(events)).toEqual({ pitch: 100, duration: 100, timing: 50 });
});
it('keeps bounded, deduplicated streams and suppresses goals for truncated sessions', () => {
	let h: Ledger = {};
	const first = task(['tomato'])[0];
	h = appendEvent(h, first);
	expect(appendEvent(h, first)).toBe(h);
	for (let i = 1; i <= 1000; i++) h = appendEvent(h, { ...first, id: String(i) });
	expect(h.events).toHaveLength(1000);
	expect(evaluate(h, salad)[0].results.every((r) => r.met === undefined)).toBe(true);
});
it('keeps first-response timing and correctness separate from retries', () => {
	const events = run(
		[true, false, true].map((correct, i) => ({
			type: 'question.attempt',
			data: {
				question: 'q',
				target: 'a',
				selected: 'b',
				attempt: i === 2 ? 2 : 1,
				correct,
				elapsedMs: 1000 * (i + 1),
			},
		})),
	);
	expect(answers.measure(events)).toEqual({ first: 50, count: 2, median: 1.5 });
});

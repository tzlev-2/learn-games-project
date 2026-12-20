import { type } from 'arktype';
import type { Evaluator } from 'learning-core';
import { labels as l } from './language';

export const steps = ['tomato', 'cucumber', 'wash', 'cut', 'bowl', 'mix'] as const;
export type Step = (typeof steps)[number];
export type Action = Step | 'hint' | 'skip';
const action = type({
	type: "'task.action'",
	data: { action: type.enumerated(...steps, 'hint', 'skip'), 'position?': '0 <= number <= 100' },
});
export function initialSalad() {
	return {
		done: [] as Step[],
		skipped: [] as Step[],
		aided: [] as Step[],
		errors: 0,
		hints: 0,
		cuts: 0,
		hits: 0,
	};
}
export type Salad = ReturnType<typeof initialSalad>;
export function available(state: Salad) {
	const remaining = steps.filter((s) => !state.done.includes(s) && !state.skipped.includes(s));
	return remaining.filter((s) => s === remaining[0] || (remaining[0] === 'tomato' && s === 'cucumber'));
}
export const cutTargets = [25, 50, 75];
export function act(state: Salad, choice: Action, position?: number): Salad {
	const allowed = available(state);
	const step = allowed[0];
	if (!step) return state;
	if (choice === 'hint')
		return { ...state, hints: state.hints + 1, aided: [...new Set([...state.aided, step])] };
	if (choice === 'skip') return { ...state, skipped: [...state.skipped, step] };
	if (!allowed.includes(choice)) return { ...state, errors: state.errors + 1 };
	if (choice === 'cut') {
		if (position === undefined) return { ...state, errors: state.errors + 1 };
		const hit = Math.abs(position - cutTargets[state.hits]) <= 8;
		state = { ...state, cuts: state.cuts + 1, hits: state.hits + Number(hit) };
		if (state.hits < cutTargets.length) return state;
	}
	return { ...state, done: [...state.done, choice] };
}
export const salad: Evaluator = {
	accepts: (e) => action.allows(e),
	describe: (e) => (action.allows(e) ? l.task[e.data.action] : e.type),
	metrics: [
		{ id: 'done', label: l.steps, unit: '/ 6', goal: { direction: 'min', value: 6, ceiling: 6 } },
		{
			id: 'independent',
			label: l.independent,
			unit: '/ 6',
			goal: { direction: 'min', value: 5, ceiling: 6 },
		},
		{ id: 'skipped', label: l.skipped, unit: '', goal: { direction: 'max', value: 0, ceiling: 6 } },
		{ id: 'hints', label: l.hints, unit: '' },
		{ id: 'errors', label: l.errors, unit: '' },
		{
			id: 'accuracy',
			label: l.accuracy,
			unit: '%',
			goal: { direction: 'min', value: 80, ceiling: 100 },
		},
		{ id: 'seconds', label: l.time, unit: l.seconds },
	],
	measure(events) {
		let state = initialSalad();
		for (const e of events) if (action.allows(e)) state = act(state, e.data.action, e.data.position);
		const complete = !available(state).length;
		return {
			done: state.done.length,
			independent: state.done.filter((s) => !state.aided.includes(s)).length,
			skipped: complete ? state.skipped.length : undefined,
			hints: state.hints,
			errors: state.errors,
			accuracy: state.cuts ? Math.round((state.hits / state.cuts) * 100) : undefined,
			seconds: complete ? Math.max(0, Math.round((events.at(-1)!.at - events[0].at) / 1000)) : undefined,
		};
	},
};

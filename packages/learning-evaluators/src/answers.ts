import { type } from 'arktype';
import type { Evaluator } from 'learning-core';
import { labels } from './language';

const attempt = type({
	type: "'question.attempt'",
	data: {
		question: 'string',
		target: 'string',
		selected: 'string',
		correct: 'boolean',
		attempt: 'number.integer >= 1',
		elapsedMs: 'number >= 0',
	},
});
export const answers: Evaluator = {
	accepts: (event) => attempt.allows(event),
	describe: (e) => (e.data.correct ? labels.success : labels.miss),
	metrics: [
		{ id: 'first', label: labels.first, unit: '%', goal: { direction: 'min', value: 80, ceiling: 100 } },
		{ id: 'count', label: labels.count, unit: '' },
		{ id: 'median', label: labels.median, unit: labels.seconds },
	],
	measure(events) {
		const first = events.filter((e) => e.data.attempt === 1);
		if (!first.length) return {};
		const times = first.map((e) => Number(e.data.elapsedMs)).sort((a, b) => a - b);
		const middle = (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2;
		return {
			first: Math.round((100 * first.filter((e) => e.data.correct).length) / first.length),
			count: first.length,
			median: Math.round(middle / 10) / 100,
		};
	},
};

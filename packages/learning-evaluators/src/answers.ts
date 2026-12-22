import { attempt } from './schemas/v4';
import { letterAttemptV1 } from './schemas/letter-board-v1';
import type { Evaluator, LearningEvent } from 'learning-core';
import { labels } from './language';

/** אימות ניסיון מכשיר במשחק האותיות. שאלות עבר בלי לוח נשארות בחוזה המקורי. */
export function validLetterAttempt(event: LearningEvent): boolean {
	return letterAttemptV1.allows(event);
}

export const answers: Evaluator = {
	accepts: (event) =>
		event?.data?.boardVersion === undefined ? attempt.allows(event) : letterAttemptV1.allows(event),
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

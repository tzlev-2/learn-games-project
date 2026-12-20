import { type } from 'arktype';
import { compareSequence, type Evaluator } from 'learning-core';
import { labels } from './language';
const note = type({
	type: "'note.expected' | 'note.played'",
	data: { pitch: '0 <= number.integer <= 127', startMs: 'number >= 0', durationMs: 'number >= 0' },
});
export function music(toleranceMs: number): Evaluator {
	const dimensions = ['pitch', 'timing', 'duration'] as const;
	return {
		accepts: (e) => note.allows(e),
		describe: (e) => (e.type === 'note.played' ? labels.played : labels.heard) + ' · ' + e.data.pitch,
		metrics: dimensions.map((id) => ({
			id,
			label: labels[id],
			unit: '%',
			goal: { direction: 'min', value: 100, ceiling: 100 },
		})),
		measure(events) {
			const notes = (kind: string) =>
				events.flatMap((e) => (note.allows(e) && e.type === kind ? [e.data] : []));
			const expected = notes('note.expected'),
				played = notes('note.played');
			if (!expected.length || !played.length) return {};
			const result = compareSequence(expected, played, toleranceMs);
			return Object.fromEntries(
				dimensions.map((id) => [
					id,
					Math.round(
						(100 * result.steps.filter((s) => s[id]).length) / Math.max(expected.length, played.length),
					),
				]),
			);
		},
	};
}

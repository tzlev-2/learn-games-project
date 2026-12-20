import type { Note } from './model';

// רצף חד־קולי. התזמון יחסי לתו הראשון, כך שזמן ההתחלה אינו חלק מהציון.
export function compareSequence(
	expected: readonly Note[],
	played: readonly Note[],
	toleranceMs: number,
) {
	const steps = expected.map((note, i) => {
		const actual = played[i];
		const startError =
			actual && actual.startMs - played[0].startMs - (note.startMs - expected[0].startMs);
		const durationError = actual && actual.durationMs - note.durationMs;
		return {
			pitch: actual?.pitch === note.pitch,
			timing: !!actual && Math.abs(startError) <= toleranceMs,
			duration: !!actual && Math.abs(durationError) <= toleranceMs,
		};
	});
	const correct =
		expected.length > 0 &&
		expected.length === played.length &&
		steps.every((s) => s.pitch && s.timing && s.duration);
	return { steps, correct };
}

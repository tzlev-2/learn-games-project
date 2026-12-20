import { type } from 'arktype';

// לתרגול קוד אין מטען חופשי. גם ספרות שנוספו בטעות נדחות.
export const recallSignal = type({
	type: "'recall.completed' | 'recall.error' | 'recall.hint'",
	data: { '+': 'reject', guided: 'boolean' },
});
export const spellingSignal = type({
	type: "'word.started' | 'word.completed' | 'word.hint' | 'word.error'",
	data: { word: 'string > 0', beginner: 'boolean' },
});
export const readingSignal = type({
	type: "'reading.shown' | 'reading.image' | 'reading.reveal' | 'reading.finished'",
	data: { word: 'string > 0', level: 'number.integer > 0' },
});
export const puzzleSignal = type({
	type: "'puzzle.ready' | 'puzzle.solved'",
	data: { image: 'string', pieces: 'number.integer > 0' },
}).or({ type: "'puzzle.joined'", data: { count: 'number.integer > 0' } });

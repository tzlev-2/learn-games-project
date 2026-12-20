// הרחבה תואמת מ־71cef5b. שאלה אינה חייבת להציג לוח.
import { type } from 'arktype';
import { item } from './v1';

export const note = type({
	pitch: 'number.integer >= 0',
	startMs: 'number >= 0',
	durationMs: 'number >= 0',
});
export const attempt = item.and({
	'correct?': 'boolean',
	'elapsedMs?': 'number >= 0',
	'notes?': note.array(),
});
export const question = type({
	id: 'string',
	session: 'string',
	at: 'number',
	target: item,
	'board?': item.array(),
	choices: attempt.array(),
	'voice?': 'boolean',
	'context?': 'string',
	'expectedNotes?': note.array(),
});
export const history = type({
	enabled: 'boolean',
	'adaptive?': 'boolean',
	questions: question.array(),
});

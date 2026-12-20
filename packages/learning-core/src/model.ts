import { ledgerSchema } from './events';
import { type } from 'arktype';

const item = type({ id: 'string', display: 'string' });
const note = type({ pitch: 'number.integer >= 0', startMs: 'number >= 0', durationMs: 'number >= 0' });
const attempt = item.and({
	'correct?': 'boolean',
	'elapsedMs?': 'number >= 0',
	'notes?': note.array(),
});
export type Note = typeof note.infer;
export type Attempt = typeof attempt.infer;
const question = type({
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
export const historySchema = ledgerSchema.and({
	enabled: 'boolean',
	'adaptive?': 'boolean',
	questions: question.array(),
});
export type History = typeof historySchema.infer;
export type Question = typeof question.infer;

export type Item = Question['target'];

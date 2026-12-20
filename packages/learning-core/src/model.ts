import { note, attempt, question } from './schemas/v2';
import { history as historySchema } from './schemas/v4';

export { historySchema };
export type Note = typeof note.infer;
export type Attempt = typeof attempt.infer;
export type Question = typeof question.infer;
export type History = typeof historySchema.infer;
export type Item = Question['target'];

export function emptyHistory(): History {
	return { schemaVersion: 4, enabled: false, questions: [] };
}

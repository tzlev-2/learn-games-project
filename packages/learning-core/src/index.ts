import { type } from 'arktype';

const item = type({ id: 'string', display: 'string' });
const question = type({
	id: 'string', session: 'string', at: 'number', target: item,
	board: item.array(), choices: item.array(), voice: 'boolean'
});
export const historySchema = type({ enabled: 'boolean', 'adaptive?': 'boolean', questions: question.array() });
export type History = typeof historySchema.infer;
export type Question = typeof question.infer;

// שומרים רק שאלות שנענו. כל ניסיון מחליף את תמונת המצב של אותה שאלה.
export function record(history: History, entry: Question): History {
	if (!history.enabled) return history;
	return {
		...history,
		questions: [...history.questions.filter(q => q.id !== entry.id), entry].slice(-500)
	};
}

export function summarize(questions: Question[]) {
	const rows = new Map<string, {
		label: string; size: number; voice: boolean; total: number; first: number;
		corrected: number; mistakes: Map<string, number>;
	}>();
	for (const { target, board, choices, voice } of questions) {
		const choice = choices[0];
		if (!choice) continue;
		const key = JSON.stringify([target.id, target.display, board.length, voice]);
		const row = rows.get(key) ?? {
			label: target.display, size: board.length, voice, total: 0,
			first: 0, corrected: 0, mistakes: new Map<string, number>()
		};
		row.total++;
		if (choice.id === target.id) row.first++;
		else {
			row.mistakes.set(choice.display, (row.mistakes.get(choice.display) ?? 0) + 1);
			if (choices.some(c => c.id === target.id)) row.corrected++;
		}
		rows.set(key, row);
	}
	return [...rows.values()].sort((a, b) => a.first / a.total - b.first / b.total);
}

type Item = Question['target'];

// טעות חוזרת לתור עד שתי הצלחות רצופות בניסיון הראשון באותם תנאים.
// סדר החזרה לפי השאלה הוותיקה ביותר, כדי לא להתעכב על פריט יחיד.
export function reviewQueue(questions: readonly Question[]) {
	const pending = new Map<string, { target: Item; successes: number; size: number; voice: boolean }>();
	for (const { target, board, choices, voice } of questions) {
		if (!choices.length) continue;
		const size = board.length;
		const key = JSON.stringify([target.id, target.display, size, voice]);
		const previous = pending.get(key);
		pending.delete(key);
		if (choices[0].id !== target.id) {
			pending.set(key, { target, size, voice, successes: 0 });
		} else if (previous?.successes === 0) {
			pending.set(key, { ...previous, successes: 1 });
		}
	}
	return [...pending.values()];
}

// סדר הלוח והיעדים כבר הוגרל במשחק. מחליפים לכל היותר פריט אחד
// ומשמרים את המיקום האקראי, מאגר המורה ומגבלות הדמיון.
export function planReview<T extends { id: string }>(
	history: History | undefined,
	board: readonly T[],
	deck: readonly T[],
	voice: boolean,
	similar?: (a: T, b: T) => boolean
): { board: readonly T[]; priority?: string } {
	if (!history?.enabled || !history.adaptive || !board.length) return { board };
	for (const entry of reviewQueue(history.questions)) {
		if (entry.size !== board.length || entry.voice !== voice) continue;
		const item = deck.find(card => card.id === entry.target.id);
		if (!item) continue;
		if (board.some(card => card.id === item.id)) return { board, priority: item.id };
		const conflicts = similar ? board.filter(card => similar(item, card)) : [];
		if (conflicts.length > 1) continue;
		const replace = conflicts[0] ?? board[0];
		return { board: board.map(card => card === replace ? item : card), priority: item.id };
	}
	return { board };
}

export function prioritize<T extends { id: string }>(shuffled: readonly T[], count: number, priority?: string) {
	const index = shuffled.findIndex(card => card.id === priority);
	if (index < 1) return shuffled.slice(0, count);
	return [shuffled[index], ...shuffled.slice(0, index), ...shuffled.slice(index + 1)].slice(0, count);
}

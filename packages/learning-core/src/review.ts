import type { History, Question, Item } from './model';
import { groupKey, isCorrect } from './tracking';

// טעות חוזרת לתור עד שתי הצלחות רצופות בניסיון הראשון באותם תנאים.
// סדר החזרה לפי השאלה הוותיקה ביותר, כדי לא להתעכב על פריט יחיד.
export function reviewQueue(questions: readonly Question[]) {
	const pending = new Map<
		string,
		{ target: Item; successes: number; size: number; voice?: boolean; context?: string }
	>();
	for (const q of questions) {
		const { target, board, choices, voice, context } = q;
		if (!choices.length) continue;
		const size = board?.length ?? 0;
		const key = groupKey(q);
		const previous = pending.get(key);
		pending.delete(key);
		if (!isCorrect(target, choices[0])) {
			pending.set(key, { target, size, voice, context, successes: 0 });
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
	similar?: (a: T, b: T) => boolean,
): { board: readonly T[]; priority?: string } {
	if (!history?.enabled || !history.adaptive || !board.length) return { board };
	for (const entry of reviewQueue(history.questions)) {
		if (entry.size !== board.length || entry.voice !== voice) continue;
		const item = deck.find((card) => card.id === entry.target.id);
		if (!item) continue;
		if (board.some((card) => card.id === item.id)) return { board, priority: item.id };
		const conflicts = similar ? board.filter((card) => similar(item, card)) : [];
		if (conflicts.length > 1) continue;
		const replace = conflicts[0] ?? board[0];
		return { board: board.map((card) => (card === replace ? item : card)), priority: item.id };
	}
	return { board };
}

export function prioritize<T extends { id: string }>(
	shuffled: readonly T[],
	count: number,
	priority?: string,
) {
	const index = shuffled.findIndex((card) => card.id === priority);
	if (index < 1) return shuffled.slice(0, count);
	return [shuffled[index], ...shuffled.slice(0, index), ...shuffled.slice(index + 1)].slice(0, count);
}

import type { History, Question, Attempt } from './model';

// שומרים רק שאלות שנענו. כל ניסיון מחליף את תמונת המצב של אותה שאלה.
export function record(history: History, entry: Question): History {
	if (!history.enabled) return history;
	return {
		...history,
		questions: [...history.questions.filter((q) => q.id !== entry.id), entry].slice(-500),
	};
}

export function isCorrect(target: Question['target'], attempt: Attempt) {
	return attempt.correct ?? attempt.id === target.id;
}

export function groupKey(q: Question) {
	return JSON.stringify([q.target.id, q.target.display, q.board?.length, q.voice, q.context]);
}

export function summarize(questions: readonly Question[]) {
	const rows = new Map<
		string,
		{
			label: string;
			size: number;
			voice?: boolean;
			context?: string;
			total: number;
			first: number;
			corrected: number;
			mistakes: Map<string, number>;
		}
	>();
	for (const q of questions) {
		const { target, board, choices, voice, context } = q;
		const choice = choices[0];
		if (!choice) continue;
		const key = groupKey(q);
		const row = rows.get(key) ?? {
			label: target.display,
			size: board?.length ?? 0,
			voice,
			context,
			total: 0,
			first: 0,
			corrected: 0,
			mistakes: new Map<string, number>(),
		};
		row.total++;
		if (isCorrect(target, choice)) row.first++;
		else {
			row.mistakes.set(choice.display, (row.mistakes.get(choice.display) ?? 0) + 1);
			if (choices.some((c) => isCorrect(target, c))) row.corrected++;
		}
		rows.set(key, row);
	}
	return [...rows.values()].sort((a, b) => a.first / a.total - b.first / b.total);
}

// אין לאחד הצלחות מתנאי תרגול שונים לנקודה אחת.
export function sessionProgress(questions: readonly Question[]) {
	const points = new Map<
		string,
		{ hits: number; total: number; at: number; context?: string; size?: number; voice?: boolean }
	>();
	for (const q of questions) {
		if (!q.choices.length) continue;
		const size = q.board?.length;
		const key = JSON.stringify([q.session, q.context, size, q.voice]);
		const point = points.get(key) ?? {
			hits: 0,
			total: 0,
			at: q.at,
			context: q.context,
			size,
			voice: q.voice,
		};
		point.total++;
		if (isCorrect(q.target, q.choices[0])) point.hits++;
		points.set(key, point);
	}
	return [...points.values()];
}

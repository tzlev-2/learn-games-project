import type { LearningEvent } from 'learning-core';
import { typingSignal } from './schemas/typing-v4';

type Edit = typeof typingSignal.infer.data;
type Row = Edit & { delay?: number; correction?: 'withHint' | 'withoutHint' };

// תיקון הוא חזרה לתחילית תקינה אחרי שגיאה, כולל ניסיון חוזר אחרי חסימה.
export function typingRows(events: readonly LearningEvent[]) {
	const rows: Row[] = [];
	let word: string | undefined;
	let last: number | undefined;
	let hinted = false;
	let wrong = false;
	for (const event of events) {
		if (event.type === 'word.started') {
			word = String(event.data.word);
			last = event.at;
			hinted = wrong = false;
		} else if (event.type === 'word.filtered') {
			wrong = false;
			last = undefined;
		} else if (event.type === 'word.hint') {
			hinted = true;
		} else if (typingSignal.allows(event)) {
			const data = event.data;
			const known = data.word === word;
			rows.push({
				...data,
				delay: known && last !== undefined ? Math.max(0, event.at - last) : undefined,
				correction:
					known && wrong && !data.errorAt && !data.blocked && data.source !== 'paste'
						? hinted
							? 'withHint'
							: 'withoutHint'
						: undefined,
			});
			wrong = data.errorAt > 0;
			last = event.at;
		}
	}
	return rows;
}

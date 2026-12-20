import { correctPrefixLength } from './input-model';
import type { SessionEvent, SessionState } from './session-types';

// אירועי הסיכום נשמרים גם כשאין פירוט קלט.
export function wordEvent(
	before: SessionState,
	after: SessionState,
	event: SessionEvent,
	beginner: boolean
) {
	if (
		after.phase === 'answering' &&
		after.current &&
		(after.current.occurrenceId !== before.current?.occurrenceId || before.phase === 'preparing')
	) {
		return { type: 'word.started', data: { word: after.current.targetWord, beginner } };
	}
	if (!before.current || before.phase !== 'answering') return;
	const data = { word: before.current.targetWord, beginner };
	if (event.type === 'hint-requested' && after.hint && !before.hint)
		return { type: 'word.hint', data };
	if (
		event.type !== 'edit' ||
		event.occurrenceId !== before.current.occurrenceId ||
		event.generation !== before.generation
	)
		return;
	if (after.completedCount > before.completedCount) return { type: 'word.completed', data };
	if (
		event.value !== before.typedValue &&
		Array.from(event.value).length >= Array.from(before.typedValue).length &&
		!data.word.startsWith(event.value)
	)
		return { type: 'word.error', data };
}

// אחרי קלט חריג מסתירים גם את עריכות ההמשך עד לחזרה לתחילית מוכרת.
export function typingStep(
	before: SessionState,
	after: SessionState,
	event: SessionEvent,
	hidden: boolean
) {
	if (
		event.type !== 'edit' ||
		!before.current ||
		before.phase !== 'answering' ||
		event.generation !== before.generation ||
		event.occurrenceId !== before.current.occurrenceId ||
		event.value === before.typedValue
	)
		return { hidden };
	const word = before.current.targetWord;
	const skip = {
		hidden: !word.startsWith(after.typedValue),
		signal: { type: 'word.filtered', at: event.now, data: { word } }
	};
	if (hidden || event.value.length > 96 || before.typedValue.length > 96) return skip;
	const previous = Array.from(before.typedValue);
	const proposed = Array.from(event.value);
	const limit = Math.min(48, Array.from(word).length + 2);
	if (Math.max(previous.length, proposed.length) > limit) return skip;
	const start = correctPrefixLength(before.typedValue, event.value);
	let end = 0;
	while (
		end < Math.min(previous.length, proposed.length) - start &&
		previous[previous.length - end - 1] === proposed[proposed.length - end - 1]
	)
		end++;
	const added = proposed.slice(start, proposed.length - end);
	const removed = previous.slice(start, previous.length - end);
	const valid = word.startsWith(event.value);
	const prefix = correctPrefixLength(event.value, word);
	if (
		proposed.length - prefix > 2 ||
		(!valid && (event.source === 'paste' || added.length > 1)) ||
		(event.source === 'paste' && added.length > 8) ||
		added.some((char) => !word.includes(char) && !/^[א-ת]$/u.test(char))
	)
		return skip;
	return {
		hidden: false,
		signal: {
			type: 'word.edit',
			at: event.now,
			data: {
				word,
				source: event.source,
				position: start + 1,
				added: added.join(''),
				removed: removed.join(''),
				errorAt: valid ? 0 : prefix + 1,
				blocked: after.typedValue !== event.value
			}
		}
	};
}

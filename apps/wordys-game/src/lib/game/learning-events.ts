import type { SessionEvent, SessionState } from './session-types';

// מדידה מתוך המעבר שאושר. שומרים רק את מילת היעד ולא את הקלט החופשי.
export function wordEvent(
	before: SessionState,
	after: SessionState,
	event: SessionEvent,
	beginner: boolean,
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
	if (event.type === 'hint-requested' && after.hint && !before.hint) return { type: 'word.hint', data };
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

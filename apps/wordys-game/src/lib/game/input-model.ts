import { language } from '$lib/services/language';

/** החלטת קלט יחידה לכל מקלדת, הדבקה והרכבה. */
export interface InputPolicy {
	beginnerMode: boolean;
	errorFeedback: boolean;
}
export interface InputEvaluation {
	value: string;
	correctPrefix: number;
	complete: boolean;
	error: boolean;
	feedback: 'none' | 'error' | 'letter';
}

/** יחידת התצוגה והמקלדת היא code point, כולל סימן מעבר ל-BMP. */
export function correctPrefixLength(value: string, target: string): number {
	const characters = Array.from(value);
	const expected = Array.from(target);
	let index = 0;
	while (index < characters.length && characters[index] === expected[index]) index += 1;
	return index;
}

export function removeLastInputCharacter(value: string): string {
	return Array.from(value).slice(0, -1).join('');
}

export function evaluateInput(
	previous: string,
	proposed: string,
	target: string,
	policy: InputPolicy
): InputEvaluation {
	const proposedLength = Array.from(proposed).length;
	const valid = correctPrefixLength(proposed, target) === proposedLength;
	const deletion = proposedLength < Array.from(previous).length;
	const accepted = !policy.beginnerMode || valid;
	const value = accepted ? proposed : previous;
	return {
		value,
		correctPrefix: correctPrefixLength(value, target),
		complete: value.length > 0 && value === target,
		error: !valid && policy.errorFeedback,
		feedback:
			!valid && !deletion && policy.errorFeedback
				? 'error'
				: valid && !deletion && proposed !== previous && proposed !== target && policy.beginnerMode
					? 'letter'
					: 'none'
	};
}

/** תווי המטרה מתווספים גם למקלדת מלאה, בלי לשנות את מצב המורה. */
const HEBREW_KEYS = language.game.keyboardRows.flatMap((row) => Array.from(row));
export function keyboardKeys(target: string, mode: 'full' | 'focused'): string[] {
	const required = Array.from(target);
	return [...new Set(mode === 'full' ? [...HEBREW_KEYS, ...required] : required)].filter(
		(char) => char !== ' '
	);
}

/** טווחי DOM הם ביחידות UTF-16, כמו selectionStart/End. */
export function replaceInputRange(
	value: string,
	start: number,
	end: number,
	inserted: string
): string {
	const from = Math.max(0, Math.min(start, value.length));
	const to = Math.max(from, Math.min(end, value.length));
	return value.slice(0, from) + inserted + value.slice(to);
}

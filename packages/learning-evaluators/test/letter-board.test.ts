import { expect, test } from 'bun:test';
import type { LearningEvent } from 'learning-core';
import { answers, validLetterAttempt } from '../src/answers';
import { letterCardIdsV1 } from '../src/schemas/letter-board-v1';
// רק הבדיקה תלויה במקור הנתונים של הספק, ללא רכיב התצוגה שלו.
import { LETTERS_ALPHABETICAL } from '../../learn-booster-kit/src/content/providers/hebrew-letters/letters';
import { ALL_VOWELS } from '../../learn-booster-kit/src/content/providers/hebrew-letters/vowels';
import {
	isValidLetterVowel,
	makePair,
} from '../../learn-booster-kit/src/content/providers/hebrew-letters/pair';

function attempt(changes: LearningEvent['data'] = {}): LearningEvent {
	return {
		id: 'e1',
		session: 's1',
		at: 1,
		type: 'question.attempt',
		data: {
			question: 'q1',
			target: 'ba',
			selected: 'b__none',
			correct: false,
			attempt: 1,
			elapsedMs: 0,
			boardVersion: 1,
			grid: '2x3',
			voice: false,
			board: JSON.stringify(['ba', 'b__none', 'va_rafe', 'v_rafe__none']),
			...changes,
		},
	};
}

test('מזהי גרסת הלוח תואמים בדיוק לצירופים התקינים של הספק', () => {
	const ids = LETTERS_ALPHABETICAL.flatMap((letter) =>
		ALL_VOWELS.filter((vowel) => isValidLetterVowel(letter, vowel)).map(
			(vowel) => makePair(letter, vowel).id,
		),
	);
	expect([...letterCardIdsV1].sort()).toEqual([...ids].sort());
	expect(new Set(ids).size).toBe(ids.length);
	for (const [i, target] of ids.entries()) {
		const selected = ids[(i + 1) % ids.length];
		const board = JSON.stringify([target, selected]);
		expect(validLetterAttempt(attempt({ board, target, selected }))).toBe(true);
	}
});

test('מותר לוח חלקי משני כרטיסים ועד לקיבולת של כל רשת', () => {
	const ids = [...letterCardIdsV1].sort((a, b) => b.length - a.length);
	const target = ids[0];
	for (const [grid, size] of Object.entries({ '2x3': 6, '3x3': 9, '3x4': 12, '4x4': 16 })) {
		for (const n of [1, 2, size - 1, size, size + 1]) {
			const board = JSON.stringify(ids.slice(0, n));
			const signal = attempt({ grid, board, target, selected: target, correct: true });
			expect(validLetterAttempt(signal)).toBe(n >= 2 && n <= size);
		}
	}
	expect(JSON.stringify(ids.slice(0, 16)).length).toBeLessThanOrEqual(1024);
});

test('נדרשים סוג האירוע וכל שדות החוזה, ללא שדות זרים', () => {
	expect(validLetterAttempt(attempt())).toBe(true);
	expect(answers.accepts(attempt())).toBe(true);
	expect(answers.accepts(attempt({ boardVersion: 2 }))).toBe(false);
	expect(answers.accepts(attempt({ board: '[]' }))).toBe(false);
	expect(validLetterAttempt({ ...attempt(), type: 'assessment.response' })).toBe(false);
	for (const field of Object.keys(attempt().data)) {
		const event = attempt();
		delete event.data[field];
		expect(validLetterAttempt(event)).toBe(false);
	}
	const invalid: LearningEvent['data'][] = [
		{ extra: 'x' },
		{ question: ' ' },
		{ attempt: 0 },
		{ attempt: 1.5 },
		{ elapsedMs: -1 },
		{ elapsedMs: Infinity },
		{ elapsedMs: NaN },
		{ boardVersion: 2 },
		{ boardVersion: '1' },
		{ voice: 1 },
		{ grid: '3x2' },
		{ correct: true },
		{ selected: 'ba' },
		{ selected: 'ga' },
		{ target: 'ga' },
	];
	for (const changes of invalid) expect(validLetterAttempt(attempt(changes))).toBe(false);
});

test('לוח פגום, כפילות או מזהה חלופי גם בכרטיס שלא נבחר נפסלים', () => {
	const boards = [
		'',
		'[',
		'null',
		'{}',
		'[]',
		'["ba", "b__none"]',
		'["ba","b__none",3]',
		'["ba","b__none","ba"]',
		'["ba","b__none",["ga"]]',
		'x'.repeat(1025),
		...['b__patah', 'ba__none', 'ma__hirik', 'sin', 'b__hataf-patah', 'unknown'].map((id) =>
			JSON.stringify(['ba', 'b__none', id]),
		),
	];
	for (const board of boards) expect(validLetterAttempt(attempt({ board }))).toBe(false);
});

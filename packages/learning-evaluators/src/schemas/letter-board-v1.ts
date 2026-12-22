import { type } from 'arktype';
import { attempt } from './v4';

// צילום של מזהי הספק בגרסה 1. שינוי עתידי במאגר המשחק לא ישנה לוחות שכבר נשמרו.
// לכל עיצור יש מזהה היסטורי לפתח, וליתר הצירופים משתמשים במזהה העיצור עצמו.
const patah = {
	a: 'a',
	b: 'ba',
	v_rafe: 'va_rafe',
	g: 'ga',
	d: 'da',
	h: 'ha',
	v: 'va',
	z: 'za',
	ch: 'cha',
	t: 'ta',
	y: 'ya',
	k: 'ka',
	ch_rafe: 'cha_rafe',
	l: 'la',
	mm: 'ma',
	nn: 'na',
	s: 'sa',
	aa: 'aa',
	p: 'pa',
	f_rafe: 'fa_rafe',
	tz: 'tza',
	q: 'qa',
	r: 'ra',
	sh: 'sha',
	sin: 'sa_sin',
	tav: 'tav',
};
const suffixes = ['kamatz', 'hirik', 'segol', 'tzere', 'holam', 'shuruk', 'kubutz', 'shva', 'none'];
export const letterCardIdsV1 = Object.freeze(
	Object.entries(patah).flatMap(([letter, legacy]) => [
		legacy,
		...suffixes.map((vowel) => `${letter}__${vowel}`),
	]),
);
const cards = new Set(letterCardIdsV1);
const capacity = { '2x3': 6, '3x3': 9, '3x4': 12, '4x4': 16 };
const board = type('string[]').atLeastLength(2).atMostLength(16);

export const letterAttemptV1 = type({
	type: "'question.attempt'",
	data: attempt.get('data').merge({
		'+': 'reject',
		question: type('1 <= string <= 1024').narrow((id) => id.trim().length > 0),
		attempt: '1 <= number.integer <= 2147483647',
		elapsedMs: type('number >= 0').atMost(Number.MAX_SAFE_INTEGER),
		boardVersion: '1',
		board: 'string <= 1024',
		voice: 'boolean',
		grid: "'2x3' | '3x3' | '3x4' | '4x4'",
	}),
}).narrow(({ data }) => {
	if (data.correct !== (data.selected === data.target)) return false;
	let ids: unknown;
	try {
		ids = JSON.parse(data.board);
	} catch {
		return false;
	}
	// לוח חלקי חוקי. משווים גם לקידוד המקורי כדי שלכל סדר יהיה ייצוג יחיד.
	return (
		board.allows(ids) &&
		ids.length <= capacity[data.grid] &&
		ids.every((id) => cards.has(id)) &&
		new Set(ids).size === ids.length &&
		ids.includes(data.target) &&
		ids.includes(data.selected) &&
		JSON.stringify(ids) === data.board
	);
});

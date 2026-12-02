import { describe, it, expect } from 'vitest';
import { fitWordLayout } from './word-layout';

describe('התאמת אותיות לשטח המשחק', () => {
	it('מגדיל מילה קצרה עד מגבלת הגובה', () => {
		expect(fitWordLayout('תה', 600, 200)).toEqual({
			size: 200,
			gap: 8,
			rows: [{ start: 0, end: 2 }]
		});
	});
	it('שומר מילה ארוכה בשורה אחת גם במסך נמוך וצר', () => {
		for (const [width, height] of [
			[292, 100],
			[680, 270],
			[520, 96]
		]) {
			const word = 'אלקטרואנצפלוגרפיה';
			const count = Array.from(word).length;
			expect(fitWordLayout(word, width, height).rows).toEqual([{ start: 0, end: count }]);
		}
	});
	it('שומר את כל אינדקסי המטרה כולל רווחים ואימוג׳י', () => {
		const word = 'אני 🧩 רוצה מים';
		const result = fitWordLayout(word, 300, 180);
		expect(
			result.rows.flatMap((row) =>
				Array.from({ length: row.end - row.start }, (_, offset) => row.start + offset)
			)
		).toEqual(Array.from(word, (_, index) => index));
	});
	it('מעביר שורות בין מילים כאשר הן נכנסות', () => {
		expect(fitWordLayout('אב גד', 200, 200).rows).toEqual([
			{ start: 0, end: 3 },
			{ start: 3, end: 5 }
		]);
	});
	it('כל סידור נשאר בתוך שתי מגבלות השטח', () => {
		for (const word of ['תה', 'אנציקלופדיה', 'אני רוצה לשתות מים']) {
			const layout = fitWordLayout(word, 292, 104);
			expect(layout.size).toBeGreaterThan(0);
			expect(
				layout.rows.length * layout.size + (layout.rows.length - 1) * layout.gap
			).toBeLessThanOrEqual(104.001);
			for (const row of layout.rows)
				expect(
					(row.end - row.start) * layout.size + (row.end - row.start - 1) * layout.gap
				).toBeLessThanOrEqual(292.001);
		}
	});
	it('מקטין מרווחים לפני שמילה ארוכה מאבדת את שטח האותיות', () => {
		const word = 'אלקטרואנצפלוגרפיה';
		const count = Array.from(word).length;
		const layout = fitWordLayout(word, 100, 100);
		expect(layout.rows).toEqual([{ start: 0, end: count }]);
		expect(layout.size).toBeGreaterThan(0);
		expect(layout.gap).toBeLessThan(8);
		expect(layout.gap).toBeCloseTo(layout.size * 0.12);
		expect(count * layout.size + (count - 1) * layout.gap).toBeCloseTo(100);
	});
	it('אינו מפצל מילה קצרה כדי להגדיל את הקוביות', () => {
		for (const word of ['חטיף', 'עוגה', 'שוקולד'])
			for (const [width, height] of [
				[692, 470],
				[362, 194],
				[292, 104]
			])
				expect(fitWordLayout(word, width, height).rows).toEqual([
					{ start: 0, end: Array.from(word).length }
				]);
	});
	it('שובר צירופים רק ברווח ושומר רצף תווים ללא אובדן', () => {
		for (const word of ['תחנת רכבת', 'אני רוצה לשתות מים', 'אני 🧩 רוצה מים', ' אב  גד '])
			for (const [width, height] of [
				[700, 450],
				[292, 104],
				[100, 200]
			]) {
				const characters = Array.from(word);
				const { rows } = fitWordLayout(word, width, height);
				expect(rows.flatMap(({ start, end }) => characters.slice(start, end))).toEqual(characters);
				for (const row of rows.slice(0, -1)) expect(characters[row.end - 1]).toBe(' ');
			}
	});
	it('ממתין למדידת שטח ולתוכן', () => {
		for (const [word, width, height] of [
			['', 100, 100],
			['תה', 0, 100],
			['תה', 100, 0]
		] as const)
			expect(fitWordLayout(word, width, height)).toEqual({ size: 0, gap: 0, rows: [] });
	});
});

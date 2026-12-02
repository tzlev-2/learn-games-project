import { describe, it, expect } from 'vitest';
import { fitWordLayout } from './word-layout';

describe('התאמת אותיות לשטח המשחק', () => {
	it('מגדיל מילה קצרה עד מגבלת הגובה', () => {
		expect(fitWordLayout('תה', 600, 200)).toEqual({ size: 200, rows: [{ start: 0, end: 2 }] });
	});
	it('מוצא את הגודל המרבי לרצף ללא רווחים גם במסך נמוך', () => {
		for (const [width, height] of [
			[292, 100],
			[680, 270],
			[520, 96]
		]) {
			const word = 'אלקטרואנצפלוגרפיה';
			const count = Array.from(word).length;
			const optimum = Math.max(
				...Array.from({ length: count }, (_, index) => {
					const columns = index + 1;
					const rows = Math.ceil(count / columns);
					return Math.min((width - (columns - 1) * 8) / columns, (height - (rows - 1) * 8) / rows);
				})
			);
			expect(fitWordLayout(word, width, height).size).toBeCloseTo(optimum);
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
			expect(layout.rows.length * layout.size + (layout.rows.length - 1) * 8).toBeLessThanOrEqual(
				104.001
			);
			for (const row of layout.rows)
				expect(
					(row.end - row.start) * layout.size + (row.end - row.start - 1) * 8
				).toBeLessThanOrEqual(292.001);
		}
	});
	it('מאזן שורות בגודל זהה במקום להשאיר אות יחידה', () => {
		expect(fitWordLayout('עוגה', 362, 194).rows).toEqual([
			{ start: 0, end: 2 },
			{ start: 2, end: 4 }
		]);
	});
	it('ממתין למדידת שטח ולתוכן', () => {
		for (const [word, width, height] of [
			['', 100, 100],
			['תה', 0, 100],
			['תה', 100, 0]
		] as const)
			expect(fitWordLayout(word, width, height)).toEqual({ size: 0, rows: [] });
	});
});

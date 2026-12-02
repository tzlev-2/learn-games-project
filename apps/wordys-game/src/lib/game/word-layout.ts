export interface WordRow {
	start: number;
	end: number;
}

export interface WordLayout {
	size: number;
	gap: number;
	rows: WordRow[];
}

const gapRatio = 0.12;

/** שבירה רק אחרי רווח; מילה שלמה נשמרת גם כשהיא ארוכה ממספר העמודות המבוקש. */
function wrapWords(characters: readonly string[], columns: number): WordRow[] {
	const rows: WordRow[] = [];
	for (let start = 0; start < characters.length; ) {
		let end = Math.min(start + columns, characters.length);
		if (end < characters.length) {
			const boundary = characters.slice(start, end).lastIndexOf(' ');
			if (boundary >= 0) end = start + boundary + 1;
			else {
				const nextSpace = characters.indexOf(' ', end);
				end = nextSpace < 0 ? characters.length : nextSpace + 1;
			}
		}
		rows.push({ start, end });
		start = end;
	}
	return rows;
}

/** גודל מרבי בציר כשמרווח הקוביות מוגבל גם ביחס לגודלן. */
function fitAxis(available: number, count: number, maxGap: number): number {
	return Math.max(
		(available - (count - 1) * maxGap) / count,
		available / (count + (count - 1) * gapRatio)
	);
}

/** הקוביות הריבועיות הגדולות ביותר בלי לפצל מילים, ללא תלות ב־DOM. */
export function fitWordLayout(word: string, width: number, height: number, gap = 8): WordLayout {
	const characters = Array.from(word);
	if (!characters.length || width <= 0 || height <= 0) return { size: 0, gap: 0, rows: [] };
	let best: WordLayout = { size: 0, gap: 0, rows: [] };
	for (let columns = characters.length; columns >= 1; columns--) {
		const rows = wrapWords(characters, columns);
		const longest = Math.max(...rows.map((row) => row.end - row.start));
		const size = Math.max(
			0,
			Math.min(fitAxis(width, longest, gap), fitAxis(height, rows.length, gap))
		);
		if (size > best.size) best = { size, gap: Math.min(gap, size * gapRatio), rows };
	}
	return best;
}

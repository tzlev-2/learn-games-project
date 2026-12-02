export interface WordRow {
	start: number;
	end: number;
}

export interface WordLayout {
	size: number;
	rows: WordRow[];
}

/** חלוקה יציבה לפי אינדקסי תווים; רווח נשאר חלק מהמטרה ומסיים שורה כשאפשר. */
function wrapCharacters(characters: readonly string[], columns: number): WordRow[] {
	const rows: WordRow[] = [];
	for (let start = 0; start < characters.length; ) {
		let end = Math.min(start + columns, characters.length);
		if (end < characters.length) {
			const boundary = characters.slice(start, end).lastIndexOf(' ');
			if (boundary > 0) end = start + boundary + 1;
		}
		rows.push({ start, end });
		start = end;
	}
	return rows;
}

/** הקוביות הריבועיות הגדולות ביותר מתוך סידורי השורות, ללא תלות ב־DOM. */
export function fitWordLayout(word: string, width: number, height: number, gap = 8): WordLayout {
	const characters = Array.from(word);
	if (!characters.length || width <= 0 || height <= 0) return { size: 0, rows: [] };
	let best: WordLayout = { size: 0, rows: [] };
	let bestSpread = Number.POSITIVE_INFINITY;
	for (let columns = characters.length; columns >= 1; columns--) {
		const rows = wrapCharacters(characters, columns);
		const longest = Math.max(...rows.map((row) => row.end - row.start));
		const size = Math.max(
			0,
			Math.min(
				(width - (longest - 1) * gap) / longest,
				(height - (rows.length - 1) * gap) / rows.length
			)
		);
		const spread = longest - Math.min(...rows.map((row) => row.end - row.start));
		// בגודל זהה מעדיפים שורות מאוזנות, כדי שלא תישאר אות יחידה מתחת לשורה ארוכה.
		if (
			size > best.size ||
			(size === best.size && size > 0 && rows.length === best.rows.length && spread < bestSpread)
		) {
			best = { size, rows };
			bestSpread = spread;
		}
	}
	return best;
}

import { err, ok, type Result } from 'learn-booster-kit';
import { decodeShelves, type Shelf } from '../content/content-model';
import {
	readSelection,
	readShelves,
	readOldWords,
	SELECTION_PREFIX,
	SHELVES_KEY,
	WORDS_KEY
} from './readers';

interface LocalContent {
	shelves?: Shelf[];
	selections: Record<string, string[]>;
}

/** מפתחות המקור נשמרים בנפרד להשוואת מצב ולשחזור מדויק. */
export function decodeLocal(local: Record<string, string>): Result<LocalContent, string> {
	const selections: Record<string, string[]> = {};
	let shelves: Shelf[] | undefined;
	try {
		for (const [key, raw] of Object.entries(local)) {
			if (typeof raw !== 'string') return err('invalid');
			const value: unknown = JSON.parse(raw);
			if (key === SHELVES_KEY || key === WORDS_KEY) {
				if (shelves) return err('ambiguous');
				const read = key === WORDS_KEY ? readOldWords(value) : readShelves(value);
				if (!read.ok) return err(read.reason);
				// אימות סמנטי כמו במשחק, אך הכריכות המקוריות נשמרות בגיבוי.
				if (decodeShelves(read.value).isErr()) return err('invalid-shelves');
				shelves = read.value.shelves;
			} else if (key.startsWith(SELECTION_PREFIX)) {
				const read = readSelection(value);
				if (!read.ok) return err(read.reason);
				selections[key] = read.value.ids;
			} else return err('invalid-key');
		}
	} catch {
		return err('invalid-json');
	}
	return ok({ shelves, selections });
}

export function encodeShelves(shelves: readonly Shelf[]) {
	return JSON.stringify({ schemaVersion: 1, shelves });
}
export function encodeSelection(ids: readonly string[]) {
	return JSON.stringify({ schemaVersion: 1, ids });
}
export function encodeLocal({ shelves, selections }: LocalContent): Record<string, string> {
	return {
		...(shelves ? { [SHELVES_KEY]: encodeShelves(shelves) } : {}),
		...Object.fromEntries(
			Object.entries(selections).map(([key, ids]) => [key, encodeSelection(ids)])
		)
	};
}

import { err, ok, type Result } from 'learn-booster-kit';
import { cloneShelves, decodeShelves, type ContentError, type Shelf } from './content-model';

import { SHELVES_KEY, WORDS_KEY, readOldWords } from '../migrations/readers';
import { encodeShelves } from '../migrations/local-content';
export { SHELVES_KEY };
export interface StorageError {
	kind: 'storage';
	operation: 'read' | 'write';
	cause: unknown;
}
export interface ConflictError {
	kind: 'conflict';
}
export type PersistenceError = ContentError | StorageError | ConflictError;
export interface ContentSnapshot {
	shelves: Shelf[];
	revision: number;
	raw: string | null;
}
export interface StoragePort {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

/** גבול האחסון שומר את המצב התקין האחרון עד שהכתיבה מסתיימת. */
export function createContentPersistence(storage: () => StoragePort, defaults: readonly Shelf[]) {
	let shelves = cloneShelves(defaults);
	let revision = 0;
	let raw: string | null = null;
	let loadError: PersistenceError | null = null;
	let loaded = false;
	let oldWords: string | null = null;
	const snapshot = (): ContentSnapshot => ({ shelves: cloneShelves(shelves), revision, raw });
	function load(): Result<ContentSnapshot, PersistenceError> {
		let stored: string | null;
		try {
			const port = storage();
			stored = port.getItem(SHELVES_KEY);
			oldWords = stored === null ? port.getItem(WORDS_KEY) : null;
		} catch (cause) {
			loadError = { kind: 'storage', operation: 'read', cause };
			return err(loadError);
		}
		let value: unknown;
		try {
			if (oldWords !== null) {
				const legacy = readOldWords(JSON.parse(oldWords));
				if (!legacy.ok) {
					loadError = { kind: 'validation', summary: legacy.reason };
					return err(loadError);
				}
				value = legacy.value;
			} else value = stored === null ? defaults : JSON.parse(stored);
		} catch {
			loadError = { kind: 'validation', summary: 'invalid-shelves-json' };
			return err(loadError);
		}
		const decoded = decodeShelves(value);
		if (decoded.isErr()) {
			loadError = decoded.error;
			return err(loadError);
		}
		// קריאה אינה משנה את המקור. עריכה מפורשת תכתוב את הגרסה הנוכחית.
		shelves = decoded.value.shelves;
		raw = stored;
		revision += 1;
		loaded = true;
		loadError = null;
		return ok(snapshot());
	}
	function check(expected: ContentSnapshot): Result<void, PersistenceError> {
		if (loadError) return err(loadError);
		if (!loaded || expected.revision !== revision || expected.raw !== raw)
			return err({ kind: 'conflict' });
		try {
			const port = storage();
			if (
				port.getItem(SHELVES_KEY) !== raw ||
				(raw === null && port.getItem(WORDS_KEY) !== oldWords)
			)
				return err({ kind: 'conflict' });
		} catch (cause) {
			return err({ kind: 'storage', operation: 'read', cause });
		}
		return ok(undefined);
	}
	function commit(
		candidate: readonly Shelf[],
		expected: ContentSnapshot
	): Result<ContentSnapshot, PersistenceError> {
		const valid = decodeShelves(candidate);
		if (valid.isErr()) return err(valid.error);
		const current = check(expected);
		if (current.isErr()) return err(current.error);
		const nextRaw = encodeShelves(valid.value.shelves);
		try {
			storage().setItem(SHELVES_KEY, nextRaw);
		} catch (cause) {
			return err({ kind: 'storage', operation: 'write', cause });
		}
		shelves = valid.value.shelves;
		raw = nextRaw;
		revision += 1;
		return ok(snapshot());
	}
	return { snapshot, load, check, commit };
}

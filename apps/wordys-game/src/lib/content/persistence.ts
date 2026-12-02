import { err, ok, type Result } from 'learn-booster-kit';
import { cloneShelves, decodeShelves, type ContentError, type Shelf } from './content-model';

export const SHELVES_KEY = 'wordys_shelves';
export interface StorageError {
	kind: 'storage';
	operation: 'read' | 'write' | 'backup';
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
	const snapshot = (): ContentSnapshot => ({ shelves: cloneShelves(shelves), revision, raw });
	function load(): Result<ContentSnapshot, PersistenceError> {
		let stored: string | null;
		try {
			stored = storage().getItem(SHELVES_KEY);
		} catch (cause) {
			loadError = { kind: 'storage', operation: 'read', cause };
			return err(loadError);
		}
		let value: unknown;
		try {
			value = stored === null ? defaults : JSON.parse(stored);
		} catch (cause) {
			loadError = { kind: 'validation', summary: 'invalid-shelves-json' };
			return err(loadError);
		}
		const decoded = decodeShelves(value);
		if (decoded.isErr()) {
			loadError = decoded.error;
			return err(loadError);
		}
		let nextRaw = stored;
		if (decoded.value.repaired && stored !== null) {
			try {
				storage().setItem(`${SHELVES_KEY}_backup`, stored);
			} catch (cause) {
				loadError = { kind: 'storage', operation: 'backup', cause };
				return err(loadError);
			}
			nextRaw = JSON.stringify(decoded.value.shelves);
			try {
				storage().setItem(SHELVES_KEY, nextRaw);
			} catch (cause) {
				loadError = { kind: 'storage', operation: 'write', cause };
				return err(loadError);
			}
		}
		shelves = decoded.value.shelves;
		raw = nextRaw;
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
			if (storage().getItem(SHELVES_KEY) !== raw) return err({ kind: 'conflict' });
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
		const nextRaw = JSON.stringify(valid.value.shelves);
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

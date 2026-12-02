import { ok, err, type Result } from 'learn-booster-kit';
import type { StorageError, StoragePort, ConflictError } from './persistence';

export function loadSelection(
	storage: () => StoragePort,
	key: string
): Result<string | null, StorageError> {
	try {
		return ok(storage().getItem(key));
	} catch (cause) {
		return err({ kind: 'storage', operation: 'read', cause });
	}
}
export function saveSelection(
	storage: () => StoragePort,
	key: string,
	ids: readonly string[],
	expectedRaw: string | null
): Result<string, StorageError | ConflictError> {
	try {
		if (storage().getItem(key) !== expectedRaw) return err({ kind: 'conflict' });
		const raw = JSON.stringify([...new Set(ids)]);
		storage().setItem(key, raw);
		return ok(raw);
	} catch (cause) {
		return err({ kind: 'storage', operation: 'write', cause });
	}
}

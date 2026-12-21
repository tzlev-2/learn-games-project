import { ok, err, type Result } from 'learn-booster-kit';
import { decodeLocal, encodeSelection } from '../migrations/local-content';
import { SELECTION_PREFIX } from '../migrations/readers';
import type { ValidationError } from 'learn-booster-kit';
import type { StorageError, StoragePort, ConflictError } from './persistence';

function validate(key: string, raw: string | null): Result<string | null, ValidationError> {
	if (!key.startsWith(SELECTION_PREFIX)) return err({ kind: 'validation', summary: 'invalid-key' });
	if (raw !== null) {
		const decoded = decodeLocal({ [key]: raw });
		if (decoded.isErr()) return err({ kind: 'validation', summary: decoded.error });
	}
	return ok(raw);
}

export function loadSelection(
	storage: () => StoragePort,
	key: string
): Result<string | null, StorageError | ValidationError> {
	try {
		return validate(key, storage().getItem(key));
	} catch (cause) {
		return err({ kind: 'storage', operation: 'read', cause });
	}
}
export function saveSelection(
	storage: () => StoragePort,
	key: string,
	ids: readonly string[],
	expectedRaw: string | null
): Result<string, StorageError | ConflictError | ValidationError> {
	try {
		const previous = validate(key, expectedRaw);
		if (previous.isErr()) return err(previous.error);
		const raw = encodeSelection([...new Set(ids)]);
		const checked = validate(key, raw);
		if (checked.isErr()) return err(checked.error);
		const port = storage();
		if (port.getItem(key) !== expectedRaw) return err({ kind: 'conflict' });
		port.setItem(key, raw);
		return ok(raw);
	} catch (cause) {
		return err({ kind: 'storage', operation: 'write', cause });
	}
}

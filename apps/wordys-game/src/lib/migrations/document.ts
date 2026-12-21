/** נקודת החיבור ל־learning-core/document. החוזה משותף, והסכמות שייכות ל־Wordys. */
interface Schema<T = unknown> {
	allows(value: unknown): value is T;
}

interface DocumentHistory<T> {
	version: number;
	schema: Schema<T>;
	previous?: Record<number, Schema>;
	steps?: Record<number, (input: unknown) => unknown>;
	legacy?: readonly { schema: Schema; upgrade(input: unknown): unknown }[];
}
export type ReadResult<T> =
	| { ok: true; value: T; from: number }
	| { ok: false; reason: 'invalid' | 'future' | 'missing_step' };

export function readDocument<T>(raw: unknown, history: DocumentHistory<T>): ReadResult<T> {
	const invalid = { ok: false, reason: 'invalid' } as const;
	if (!raw || typeof raw !== 'object') return invalid;
	let value: unknown = raw;
	let from: number;
	if ('schemaVersion' in raw) {
		const version = raw.schemaVersion;
		if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1)
			return invalid;
		if (version > history.version) return { ok: false, reason: 'future' };
		from = version;
	} else {
		const matches = history.legacy?.filter((entry) => entry.schema.allows(raw));
		if (matches?.length !== 1) return invalid;
		value = matches[0].upgrade(raw);
		from = 0;
	}
	for (let version = from || 1; version < history.version; version++) {
		const schema = history.previous?.[version];
		const step = history.steps?.[version];
		if (!schema || !step) return { ok: false, reason: 'missing_step' };
		if (!schema.allows(value)) return invalid;
		value = step(value);
	}
	return history.schema.allows(value) ? { ok: true, value, from } : invalid;
}

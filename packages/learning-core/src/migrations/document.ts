interface Schema<T> {
	allows(raw: unknown): raw is T;
}

interface DocumentFormat<
	T,
	Previous extends Record<number, unknown>,
	Legacy extends readonly unknown[],
> {
	version: number;
	schema: Schema<T>;
	previous?: { [V in keyof Previous]: Schema<Previous[V]> };
	steps?: { [V in keyof Previous]?: (value: Previous[V]) => unknown };
	legacy?: {
		readonly [I in keyof Legacy]: {
			schema: Schema<Legacy[I]>;
			upgrade: (value: Legacy[I]) => unknown;
		};
	};
}

export type DocumentResult<T> =
	| { ok: true; value: T; from: number }
	| { ok: false; reason: 'invalid' | 'future' | 'missing_step' };

const invalid = { ok: false, reason: 'invalid' } as const;
const missing = { ok: false, reason: 'missing_step' } as const;

function isVersion(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function versionOf(raw: unknown): number | undefined {
	if (!raw || typeof raw !== 'object') return undefined;
	// מדפי Wordys ובחירות נשמרו כמערכים. רק סכמת מורשת מפורשת רשאית לקבל אותם.
	if (Array.isArray(raw)) return 'schemaVersion' in raw ? undefined : 0;
	if (!('schemaVersion' in raw)) return 0;
	return Object.hasOwn(raw, 'schemaVersion') && isVersion(raw.schemaVersion)
		? raw.schemaVersion
		: undefined;
}

/**
 * מאמת מסמך מול סכמת המקור ומתקדם בצעדים טהורים לגרסה הנוכחית.
 * מקור ללא מספר מזוהה רק בהתאמה יחידה ומסומן בתוצאה כ־from: 0.
 */
export function readDocument<
	T,
	Previous extends Record<number, unknown>,
	Legacy extends readonly unknown[],
>(raw: unknown, format: DocumentFormat<T, Previous, Legacy>): DocumentResult<T> {
	try {
		const from = versionOf(raw);
		if (from === undefined || !isVersion(format.version)) return invalid;
		if (from > format.version) return { ok: false, reason: 'future' };

		let value: unknown = raw;
		if (from === 0) {
			const matches = format.legacy?.filter(({ schema }) => schema.allows(raw));
			if (matches?.length !== 1) return invalid;
			value = matches[0].upgrade(structuredClone(raw));
		}

		for (let version = Math.max(1, from); version < format.version; version++) {
			const schema = format.previous?.[version];
			if (!schema) return version === from ? invalid : missing;
			if (versionOf(value) !== version || !schema.allows(value)) return invalid;
			const step = format.steps?.[version];
			if (!step) return missing;
			// רק הצעד הראשון פועל על עותק של המקור. קריאה עדכנית אינה מעתיקה דבר.
			value = step(version === from ? structuredClone(value) : value);
		}
		return versionOf(value) === format.version && format.schema.allows(value)
			? { ok: true, value, from }
			: invalid;
	} catch {
		return invalid;
	}
}

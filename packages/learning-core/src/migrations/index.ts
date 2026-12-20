import { history as v1 } from '../schemas/v1';
import { history as v2 } from '../schemas/v2';
import { history as v3 } from '../schemas/v3';
import { history as v4 } from '../schemas/v4';
import type { History } from '../model';

export const HISTORY_VERSION = 4 satisfies History['schemaVersion'];
export const historySchemas = { 1: v1, 2: v2, 3: v3, 4: v4 } as const;
export type HistoryVersion = keyof typeof historySchemas;
export type MigrationError = 'invalid' | 'future';
export type MigrationResult =
	| { ok: true; history: History; from: HistoryVersion }
	| { ok: false; reason: MigrationError };

// הגרסאות הישנות הוסיפו שדות אופציונליים. אין לשחזר מדידות שלא נאספו.
type Previous = Exclude<HistoryVersion, typeof HISTORY_VERSION>;
const steps = {
	1: (raw: unknown) => (v1.allows(raw) ? { ...raw, schemaVersion: 2 } : undefined),
	2: (raw: unknown) => (v2.allows(raw) ? { ...raw, schemaVersion: 3 } : undefined),
	3: (raw: unknown) => (v3.allows(raw) ? { ...raw, schemaVersion: 4 } : undefined),
} satisfies Record<Previous, (raw: unknown) => unknown>;

function legacyVersion(raw: object): 1 | 2 | 3 {
	if ('events' in raw || 'partial' in raw || 'thresholds' in raw) return 3;
	// במקרה של חפיפה בוחרים את המבנה המוקדם המתאים. כל שלב נבדק גם מול הסכמה הבאה.
	if (
		v1.allows(raw) &&
		raw.questions.every(
			(q) =>
				!('context' in q || 'expectedNotes' in q) &&
				q.choices.every((c) => !('notes' in c || 'correct' in c || 'elapsedMs' in c)),
		)
	)
		return 1;
	return 2;
}

export function migrateHistory(raw: unknown): MigrationResult {
	const invalid = { ok: false, reason: 'invalid' } as const;
	if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid;
	const from = 'schemaVersion' in raw ? raw.schemaVersion : legacyVersion(raw);
	if (typeof from !== 'number' || !Number.isSafeInteger(from) || from < 1) return invalid;
	if (from > HISTORY_VERSION) return { ok: false, reason: 'future' };

	if (!Object.hasOwn(historySchemas, from)) return invalid;
	let value: unknown = raw;
	for (let version = from; version < HISTORY_VERSION; version++) {
		const step = steps[version as Previous];
		if (!step) return invalid;
		const next = step(value);
		if (next?.schemaVersion !== version + 1) return invalid;
		value = next;
	}
	return historySchemas[HISTORY_VERSION].allows(value)
		? { ok: true, history: value, from: from as HistoryVersion }
		: invalid;
}

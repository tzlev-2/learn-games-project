import { expect, it } from 'bun:test';
import { HISTORY_VERSION, historySchema, historySchemas, migrateHistory } from '../src';

const item = { id: 'm', display: '\u05de\u05b4' };
const q = { id: 'q', session: 's', at: 1, target: item };
const note = { pitch: 60, startMs: 200, durationMs: 100 };
const v1 = {
	enabled: true,
	adaptive: false,
	questions: [{ ...q, board: [item], voice: false, choices: [item] }],
};
const v2 = {
	enabled: false,
	questions: [
		{
			...q,
			expectedNotes: [note],
			choices: [{ ...item, notes: [note], correct: false, elapsedMs: 75 }],
		},
	],
};
const v3 = {
	...v2,
	thresholds: { accuracy: 80 },
	partial: ['s'],
	events: [{ type: 'task.action', data: { action: 'wash' }, id: 'e', session: 's', at: 10 }],
};
const v4 = { ...v3, schemaVersion: 4 };

for (const [version, original] of [
	[1, v1],
	[2, v2],
	[3, v3],
	[4, v4],
] as const) {
	it('preserves every field and upgrades idempotently from v' + version, () => {
		const expected = structuredClone(original);
		expect(historySchemas[version].allows(original)).toBe(true);
		const result = migrateHistory(original);
		expect(original).toEqual(expected);
		expect(result).toEqual({
			ok: true,
			from: version,
			history: { ...expected, schemaVersion: HISTORY_VERSION },
		});
		if (!result.ok) return;
		expect(historySchema.allows(result.history)).toBe(true);
		expect(migrateHistory(result.history)).toEqual({ ...result, from: HISTORY_VERSION });
	});
}
it('guards the latest schema against untagged and future records', () => {
	expect(historySchema.allows(v3)).toBe(false);
	expect(migrateHistory({ ...v3, schemaVersion: 5 })).toEqual({ ok: false, reason: 'future' });
	expect(migrateHistory({ schemaVersion: 999 })).toEqual({ ok: false, reason: 'future' });
});
it('does not reinterpret corrupt data as an earlier version', () => {
	for (const bad of [
		null,
		undefined,
		[],
		{},
		'bad',
		{ ...v1, questions: [{ ...q, choices: [{ ...item, notes: 42 }] }] },
		{ ...v3, events: [{}] },
		{ ...v3, thresholds: { a: -1 } },
		{ ...v3, partial: [5] },
		...[0, -1, 1.5, NaN, null, undefined, '4'].map((schemaVersion) => ({ ...v1, schemaVersion })),
	]) {
		expect(migrateHistory(bad)).toEqual({ ok: false, reason: 'invalid' });
	}
});

import { type } from 'arktype';
import { expect, it } from 'bun:test';
import { migrateHistory } from 'learning-core';
import { readDocument } from 'learning-core/document';

const old = type({ '+': 'reject', name: 'string' });
const v1 = type({ '+': 'reject', schemaVersion: '1', name: 'string' });
const v2 = type({ '+': 'reject', schemaVersion: '2', title: 'string' });
const v3 = type({ '+': 'reject', schemaVersion: '3', titles: 'string[]' });
const source = { schemaVersion: 1, name: 'one' };
const target: typeof v3.infer = { schemaVersion: 3, titles: ['one'] };
const legacy = {
	schema: old,
	upgrade: (value: typeof old.infer) => ({ ...value, schemaVersion: 1 }),
};
const format = {
	version: 3,
	schema: v3,
	previous: { 1: v1, 2: v2 },
	steps: {
		1: (value: typeof v1.infer) => ({ schemaVersion: 2, title: value.name }),
		2: (value: typeof v2.infer) => ({ schemaVersion: 3, titles: [value.title] }),
	},
	legacy: [legacy],
} as const;
const invalid = { ok: false, reason: 'invalid' } as const;
const missing = { ok: false, reason: 'missing_step' } as const;

it('validates each source and upgrades one version at a time without changing it', () => {
	for (const [from, raw] of [
		[0, { name: 'one' }],
		[1, source],
		[2, { schemaVersion: 2, title: 'one' }],
		[3, target],
	] as const) {
		const before = structuredClone(raw);
		const result = readDocument(raw, format);
		expect(raw).toEqual(before);
		expect(result).toEqual({ ok: true, from, value: target });
		if (result.ok) {
			expect(result.value.titles).toEqual(['one']);
			expect(readDocument(result.value, format)).toEqual({ ...result, from: 3 });
		}
	}
});

it('requires exactly one matching untagged format before calling its upgrade', () => {
	const raw = { name: 'one' };
	let upgrades = 0;
	const overlapping = { schema: type({ name: 'string' }), upgrade: () => ++upgrades };
	expect(readDocument(raw, { version: 1, schema: v1 })).toEqual(invalid);
	expect(readDocument(raw, { ...format, legacy: [legacy, overlapping] })).toEqual(invalid);
	expect(upgrades).toBe(0);
	expect(
		readDocument(raw, { ...format, legacy: [{ schema: old, upgrade: () => target }] }),
	).toEqual(invalid);
});

it('never falls back to legacy for explicit versions or accepts an invalid document', () => {
	for (const raw of [
		null,
		undefined,
		'one',
		[],
		{},
		{ name: 'one', extra: 1 },
		{ schemaVersion: 1 },
		{ ...target, extra: true },
		{ ...source, name: 7 },
		{ ...target, titles: 7 },
		...[-1, 0, 0.1, NaN, Infinity, 2 ** 53, undefined, null, '1'].map((schemaVersion) => ({
			...source,
			schemaVersion,
		})),
	]) {
		expect(readDocument(raw, format)).toEqual(invalid);
	}
	expect(readDocument({ schemaVersion: 4 }, format)).toEqual({ ok: false, reason: 'future' });
	expect(readDocument(source, { version: 3, schema: v3 })).toEqual(invalid);
});

it('requires an own, positive version and verifies even a permissive migration target', () => {
	const inherited = Object.assign(Object.create({ schemaVersion: 1 }), { name: 'one' });
	expect(readDocument(inherited, format)).toEqual(invalid);
	expect(readDocument(source, { version: 0, schema: v1 })).toEqual(invalid);
	const result = readDocument(source, {
		version: 2,
		schema: type({ schemaVersion: 'number', name: 'string' }),
		previous: { 1: v1 },
		steps: { 1: (value) => value },
	});
	expect(result).toEqual(invalid);
});

it('rejects gaps, invalid intermediate results, skipped versions and invalid targets', () => {
	expect(readDocument(source, { ...format, steps: {} })).toEqual(missing);
	expect(readDocument(source, { ...format, steps: { 1: format.steps[1] } })).toEqual(missing);
	expect(readDocument(source, { ...format, previous: { 1: v1 } })).toEqual(missing);
	for (const broken of [undefined, { schemaVersion: 2, title: 1 }, target]) {
		const steps = { 1: () => broken, 2: () => target };
		expect(readDocument(source, { ...format, steps })).toEqual(invalid);
	}
	const steps = { ...format.steps, 2: () => ({ ...target, titles: [123] }) };
	expect(readDocument(source, { ...format, steps })).toEqual(invalid);
});

it('isolates the input even when a faulty upgrade mutates nested data and throws', () => {
	const raw = structuredClone(target);
	const result = readDocument(raw, {
		version: 4,
		schema: type({ schemaVersion: '4' }),
		previous: { 3: v3 },
		steps: {
			3: (value) => {
				value.titles.pop();
				throw new Error('failed');
			},
		},
	});
	expect(result).toEqual(invalid);
	expect(raw).toEqual(target);
});

it('keeps the original history reader and its historical overlap rule', () => {
	const raw = { enabled: false, questions: [] };
	const history = { ...raw, schemaVersion: 4 } as const;
	expect(migrateHistory(raw)).toEqual({ ok: true, history, from: 1 });
	expect(migrateHistory(history)).toEqual({ ok: true, history, from: 4 });
	expect(migrateHistory({ ...history, schemaVersion: 5 })).toEqual({ ok: false, reason: 'future' });
});

it('accepts a legacy array only through one explicit array schema', () => {
	const legacy = { schema: type('string[]'), upgrade: (names: string[]) => ({ schemaVersion: 1, name: names[0] }) };
	const history = { version: 1, schema: v1, legacy: [legacy] };
	expect(readDocument(['one'], history)).toEqual({ ok: true, value: source, from: 0 });
	expect(readDocument(['one'], { version: 1, schema: v1 })).toEqual(invalid);
	expect(readDocument(['one'], { ...history, legacy: [legacy, legacy] })).toEqual(invalid);
	expect(readDocument(Object.assign(['one'], { schemaVersion: 1 }), history)).toEqual(invalid);
	expect(readDocument([], history)).toEqual(invalid);
});

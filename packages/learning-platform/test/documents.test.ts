import { expect, it } from 'bun:test';
import {
  readStoredBatch,
  readStoredPublication,
  storedBatch,
  storedPublication,
  type Batch,
  type Publication,
  type StoredBatch,
  type StoredPublication
} from 'learning-platform';

const origin = { subject: 'teacher', receivedAt: 123 };
const pin = { id: 'list', revision: 42 };
const batch: Batch = {
  schemaVersion: 1,
  gameId: 'wordys-game',
  skillId: 'spelling',
  content: pin,
  events: [{ id: 'e', sequence: 7, at: 100, type: 'word.started', data: { word: 'doc' } }]
};
const publication: Publication = {
  schemaVersion: 1,
  title: 'list',
  source: pin,
  items: [
    { type: 'word', id: 'i', text: 'doc', image: { provider: 'local', key: 'i', version: '4' } }
  ]
};

for (const [label, read, schema, value] of [
  ['batch', readStoredBatch, storedBatch, batch],
  ['publication', readStoredPublication, storedPublication, publication]
] as const) {
  const legacy = { ...origin, value };
  const current = { ...legacy, schemaVersion: 1 } as const;
  const invalid = { ok: false, reason: 'invalid' } as const;
  const future = { ok: false, reason: 'future' } as const;

  it(label + ' adds only the envelope version, preserving origin and the published value', () => {
    const original = structuredClone(legacy);
    expect(schema.allows(legacy)).toBe(true);
    expect(schema.allows(current)).toBe(false);
    const result = read(legacy);
    if (!result.ok) throw new Error(result.reason);
    expect(result.from).toBe(0);
    expect(current).toEqual(result.value);
    expect(legacy).toEqual(original);
    expect(read(result.value)).toEqual({ ...result, from: 1 });
  });

  it(label + ' checks envelope and inner versions independently', () => {
    expect(read({ ...current, schemaVersion: 2 })).toEqual(future);
    expect(read({ ...current, schemaVersion: undefined })).toEqual(invalid);
    expect(read({ ...current, schemaVersion: 0 })).toEqual(invalid);
    for (const raw of [legacy, current]) {
      expect(read({ ...raw, value: { schemaVersion: 2 } })).toEqual(future);
      expect(read({ ...raw, value: { ...value, schemaVersion: '1' } })).toEqual(invalid);
      expect(read({ ...raw, value: { ...value, extra: true } })).toEqual(invalid);
      expect(read({ ...raw, value: null })).toEqual(invalid);
      const { schemaVersion, ...untagged } = value;
      expect(read({ ...raw, value: untagged })).toEqual(invalid);
      expect(read({ ...raw, subject: '' })).toEqual(invalid);
      expect(read({ ...raw, receivedAt: -1 })).toEqual(invalid);
      expect(read({ ...raw, extra: true })).toEqual(invalid);
    }
  });
}

it('keeps content and tracking formats separate and validates their nested structures', () => {
  const readBatch = readStoredBatch({ ...origin, value: batch });
  const readPublication = readStoredPublication({ ...origin, value: publication });
  if (!readBatch.ok || !readPublication.ok) throw new Error('expected valid documents');
  const storedEvents: StoredBatch = readBatch.value;
  const storedContent: StoredPublication = readPublication.value;
  expect(readStoredBatch(storedContent).ok).toBe(false);
  expect(readStoredPublication(storedEvents).ok).toBe(false);
  expect(readStoredBatch({ ...storedEvents, value: { ...batch, events: [{}] } }).ok).toBe(false);
  expect(readStoredPublication({ ...storedContent, value: { ...publication, items: [] } }).ok).toBe(
    false
  );
});

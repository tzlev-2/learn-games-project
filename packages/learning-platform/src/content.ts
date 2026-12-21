import { assign, publish, type Publication } from './schemas/v1';
import { readStoredPublication } from './documents';
import { ok, fail, type Result, type RecordVersion } from './contracts';

export type Edition = Publication & { revision: number };

function unique(values: readonly string[]) {
  return new Set(values).size === values.length;
}
export function validItems(items: Publication['items']) {
  return (
    unique(items.map((i) => i.id)) &&
    items.every(
      (i) =>
        i.type === 'word' ||
        (unique(i.options.map((o) => o.id)) &&
          unique(i.options.map((o) => o.text.trim().normalize('NFC'))) &&
          i.options.some((o) => o.id === i.correctId))
    )
  );
}

export function readEdition(row: RecordVersion | null): Result<Edition> {
  if (!row) return fail('not_found');
  const document = readStoredPublication(row.payload);
  if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'corrupt');
  if (!validItems(document.value.value.items)) return fail('corrupt');
  return ok({ ...document.value.value, revision: row.revision });
}

export function draft(input: unknown): Result<Publication> {
  if (!publish.allows(input) || !validItems(input.items)) return fail('invalid');
  return ok({ schemaVersion: 1, title: input.title, items: input.items });
}

// הפקת עותק לתלמיד לפי גרסה מסוימת, בלי לשנות את ספריית המקור.
export function personalize(base: Edition, input: typeof assign.infer): Result<Publication> {
  const { omit = [], replace = [] } = input;
  const ids = [...omit, ...replace.map((item) => item.id)];
  if (
    input.source.revision !== base.revision ||
    !unique(ids) ||
    ids.some((id) => !base.items.some((item) => item.id === id))
  )
    return fail('invalid');
  const items = base.items
    .filter((item) => !omit.includes(item.id))
    .map((item) => replace.find((r) => r.id === item.id) ?? item);
  if (
    !items.length ||
    !validItems(items) ||
    items.some((item) => base.items.find((i) => i.id === item.id)?.type !== item.type)
  )
    return fail('invalid');
  return ok({ schemaVersion: 1, title: base.title, items, source: input.source });
}
export function mediaRefs(content: Publication) {
  return content.items.flatMap((item) => [
    ...(item.type === 'word' && item.image ? [item.image] : []),
    ...(item.audio ? [item.audio] : [])
  ]);
}

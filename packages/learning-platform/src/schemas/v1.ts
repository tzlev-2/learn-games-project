import { type } from 'arktype';

// גרסת התעבורה נפרדת מגרסת מסמך ההיסטוריה המקומי.
export const id = type(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/);
const revision = type('1 <= number.integer <= 2147483647');
const text = type('1 <= string <= 256').narrow((value) => value.trim().length > 0);
const resource = type({ '+': 'reject', provider: id, key: text, version: id });
export type Resource = typeof resource.infer;

const word = type({
  '+': 'reject',
  type: "'word'",
  id,
  text,
  'vocalizedText?': text,
  'spokenText?': text,
  'image?': resource,
  'audio?': resource
});
const option = type({ '+': 'reject', id, text });
const choice = type({
  '+': 'reject',
  type: "'choice'",
  id,
  prompt: text,
  options: option.array().atLeastLength(2).atMostLength(4),
  correctId: id,
  'audio?': resource
});
const items = word.or(choice).array().atLeastLength(1).atMostLength(200);
export const pin = type({ '+': 'reject', id, revision });
export type Pin = typeof pin.infer;
const version = {
  schemaVersion: '1',
  expectedRevision: '0 <= number.integer < 2147483647'
} as const;
export const publish = type({ '+': 'reject', ...version, title: text, items });
export const assign = type({
  '+': 'reject',
  ...version,
  source: pin,
  'omit?': id.array().atMostLength(200),
  'replace?': word.or(choice).array().atMostLength(200)
});
export const publication = type({
  '+': 'reject',
  schemaVersion: '1',
  title: text,
  items,
  'source?': pin
});
export type Publication = typeof publication.infer;

const value = type('string <= 1024 | number | boolean').narrow(
  (x) => typeof x !== 'number' || Number.isFinite(x)
);
export const observation = type({
  '+': 'reject',
  id,
  sequence: revision,
  at: '0 <= number.integer <= 8640000000000000',
  type: id,
  data: type.Record('string', value)
});
export const batch = type({
  '+': 'reject',
  schemaVersion: '1',
  gameId: id,
  skillId: id,
  'content?': pin,
  events: observation.array().atLeastLength(1).atMostLength(100)
});
export type Batch = typeof batch.infer;
export type Observation = typeof observation.infer;
export const permissions = type.enumerated(
  'library.read',
  'library.publish',
  'content.read',
  'content.publish',
  'learning.record',
  'learning.summary.read',
  'learning.events.read',
  'learning.typing.read'
);
export const principal = type({
  '+': 'reject',
  subject: id,
  workspaceId: id,
  learners: id.array().or("'*'"),
  permissions: permissions.array()
});
export type Principal = typeof principal.infer;

// פרטי זהות השולח וזמן הקליטה נוספים בשרת בלבד.
const origin = { subject: id, receivedAt: '0 <= number.integer <= 8640000000000000' } as const;
export const storedPublication = type({ '+': 'reject', ...origin, value: publication });
export const storedBatch = type({ '+': 'reject', ...origin, value: batch });

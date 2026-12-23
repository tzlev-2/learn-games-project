import { type } from 'arktype';
import { id, batch, pin, publication, validItems } from 'learning-platform';

const scope = { workspaceId: id, learnerId: id, deviceId: id };
const timestamp = '1 <= number.integer <= 8640000000000000';
const secret = type(/^[\x21-\x7e]{16,512}$/);
const identity = { ...scope, nickname: '1 <= string <= 256', expiresAt: timestamp } as const;
export const device = type({ '+': 'reject', ...identity });
export const claim = type({ '+': 'reject', ...identity, token: secret });
export const challenge = type({
  '+': 'reject',
  code: '1 <= string <= 64',
  claimToken: secret,
  expiresAt: timestamp
});
// השם מוצג לפני חיבור בקישור ואינו נשמר.
export const offer = type({ '+': 'reject', nickname: identity.nickname, expiresAt: timestamp });

// הבחירה במעקב חלה רק על הצימוד הזה. את קוד הבקשה לא שומרים.
export const connection = type({
  '+': 'reject',
  schemaVersion: '1',
  grant: claim,
  tracking: 'boolean'
});
export const edition = publication
  .merge({ revision: '1 <= number.integer <= 2147483647' })
  .narrow((data) => validItems(data.items));
const asset = type({
  '+': 'reject',
  itemId: id,
  kind: "'image' | 'audio'",
  blob: 'Blob',
  size: 'number.integer > 0'
});
export const collection = type({
  '+': 'reject',
  id,
  data: edition,
  assets: asset.array()
}).narrow(({ data, assets }) => {
  let index = 0;
  for (const item of data.items) {
    for (const kind of ['image', 'audio'] as const) {
      const ref = kind === 'image' ? item.type === 'word' && item.image : item.audio;
      if (!ref) continue;
      const file = assets[index++];
      const types = kind === 'image' ? ['image/png', 'image/jpeg'] : ['audio/wav', 'audio/mpeg'];
      if (
        ref.provider !== 'private' ||
        !id.allows(ref.key) ||
        !file ||
        file.itemId !== item.id ||
        file.kind !== kind ||
        !types.includes(file.blob.type) ||
        file.size !== file.blob.size
      )
        return false;
    }
  }
  return index === assets.length;
});
export const library = type({
  '+': 'reject',
  schemaVersion: '1',
  ...scope,
  collections: collection.array()
}).narrow(({ collections }) => new Set(collections.map((c) => c.id)).size === collections.length);

const stream = { ...scope, session: id, schemaVersion: '1' } as const;
export const cursor = type({
  '+': 'reject',
  ...stream,
  gameId: id,
  skillId: id,
  content: pin,
  written: '1 <= number.integer <= 2147483647',
  confirmed: '0 <= number.integer <= 2147483647'
}).narrow(({ written, confirmed }) => confirmed <= written);
export const envelope = type({
  '+': 'reject',
  ...stream,
  value: batch
}).narrow(
  ({ value }) =>
    !!value.content &&
    value.events.every((e, i) => e.sequence === value.events[0].sequence + i) &&
    new Set(value.events.map((e) => e.id)).size === value.events.length
);
export const receipt = type({
  '+': 'reject',
  accepted: '0 <= number.integer <= 100',
  duplicates: '0 <= number.integer <= 100',
  nextSequence: '1 <= number.integer <= 2147483648'
});

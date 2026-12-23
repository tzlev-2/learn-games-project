import { createHash } from 'node:crypto';
import { expect, it } from 'bun:test';
import { id, publish } from 'learning-platform';
import {
  defaultCollections,
  defaultEdition,
  defaultId,
  defaultMedia,
  defaultShelves,
  isDefault
} from 'learning-platform/defaults';

it('כל קופסה היא אוסף תקין שאפשר לפתוח בכל לקוח', () => {
  const boxes = defaultShelves.flatMap((shelf) => shelf.boxes);
  expect(defaultCollections.map((c) => c.id)).toEqual(boxes.map((box) => defaultId(box.id)));
  expect(new Set(defaultCollections.map((c) => c.id)).size).toBe(boxes.length);
  for (const { id: key, data } of defaultCollections) {
    const { revision, ...value } = data;
    expect(id.allows(key) && isDefault(key)).toBe(true);
    // נקודתיים מקודדות בכתובת ונדחות ברשימת הנתיבים של אתר המשחקים.
    expect(key).toMatch(/^[\w.-]+$/);
    expect(publish.allows({ ...value, expectedRevision: revision - 1 })).toBe(true);
    expect(defaultEdition({ id: key, revision })).toBe(data);
    expect(defaultEdition({ id: key, revision: revision + 1 })).toBeUndefined();
  }
  expect(isDefault('words-' + 'a'.repeat(32))).toBe(false);
});

it('מילה מופיעה באוסף אחד, ולכל מילה הקלטה', () => {
  const words = defaultCollections.flatMap(({ data }) => data.items.map((item) => item.id));
  expect(new Set(words).size).toBe(words.length);
  expect(words.filter((word) => defaultMedia(word).image)).toHaveLength(43);
  expect(words.every((word) => defaultMedia(word).audio)).toBe(true);
});

// אם הבדיקה נכשלת, תוכן של גרסה שכבר נמצאת במכשירים השתנה.
// יש להשאיר את הגרסה הישנה, להוסיף גרסה חדשה לאוסף שהשתנה ורק אז לעדכן כאן.
it('תוכן הגרסאות הקיימות אינו משתנה', () => {
  const digest = createHash('sha256').update(JSON.stringify(defaultCollections)).digest('hex');
  expect(digest).toBe('5c63a52d91bfbda1dd9cca19ac562d398d2695a87c2904fca83e6f1132921348');
});

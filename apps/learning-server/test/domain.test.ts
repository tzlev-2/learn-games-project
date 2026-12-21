import { expect, test } from 'bun:test';
import {
  batch,
  defaultActivities,
  draft,
  fromTracker,
  planBatch,
  restore,
  type Batch
} from 'learning-platform';

const data = { word: 'בית', beginner: false };
const e = { id: 'a', sequence: 1, at: 20, type: 'word.started', data };
const input: Batch = { schemaVersion: 1, events: [e], gameId: 'wordys-game', skillId: 'spelling' };
const row = { revision: 1, payload: { subject: 'device', receivedAt: 30, value: input } };

test('retries compare by field values, preserve separate actions, and do not mutate input', () => {
  const state = restore('a', [row], defaultActivities);
  if (!state.ok) throw Error(state.reason);
  const b = { ...e, id: 'b', sequence: 2 };
  const retry = { ...e, data: { beginner: false, word: 'בית' } };
  const events = [b, retry, b];
  Object.freeze(events);
  const result = planBatch('a', state.value, { ...input, events }, defaultActivities);
  expect(result).toMatchObject({
    ok: true,
    value: { receipt: { duplicates: 2, accepted: 1, nextSequence: 3 }, write: { events: [b] } }
  });
  expect(events[0]).toBe(b);
  expect(state.value?.events).toEqual([e]);
});

test('rejects invalid and ambiguous content, malformed batches and a damaged session', () => {
  const item = {
    id: 'a',
    type: 'choice',
    prompt: 'Q',
    correctId: 'a',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: ' A ' }
    ]
  };
  expect(draft({ schemaVersion: 1, expectedRevision: 0, title: 'Quiz', items: [item] }).ok).toBe(
    false
  );
  expect(batch.allows({ ...input, events: [] })).toBe(false);
  expect(batch.allows({ ...input, events: [{ ...e, sequence: 0 }] })).toBe(false);
  expect(batch.allows({ ...input, events: [{ ...e, at: Infinity }] })).toBe(false);
  expect(batch.allows({ ...input, subject: 'forged' })).toBe(false);
  expect(batch.allows({ ...input, events: Array(101).fill(e) })).toBe(false);
  expect(restore('a', [row, { ...row, revision: 2 }], defaultActivities)).toEqual({
    ok: false,
    reason: 'corrupt'
  });
});

test('recognizes existing game and skill pairs without inferring the game from the payload', () => {
  for (const [game, skill] of [
    ['lotto-game', 'pair-matching'],
    ['sort-cards-game', 'classification'],
    ['train-addition-game', 'addition'],
    ['find-letter-game', 'letter-recognition'],
    ['find-letter-game', 'reading-baseline'],
    ['passcode-practice', 'recall'],
    ['wordys-game', 'spelling'],
    ['jigsaw-puzzle-game', 'assembly'],
    ['read-faster', 'exposure'],
    ['gingim', 'observations']
  ]) {
    expect(defaultActivities(game, skill)).toBeDefined();
    expect(defaultActivities(game, 'other')).toBeUndefined();
  }
  expect(fromTracker('x', input, [], 1).ok).toBe(false);
});

test('vowels distinguish choices while canonical variants of the same Hebrew spelling do not', () => {
  const question = (texts: string[]) =>
    draft({
      schemaVersion: 1,
      expectedRevision: 0,
      title: 'Quiz',
      items: [
        {
          type: 'choice',
          id: 'q',
          prompt: 'Q',
          correctId: 'a0',
          options: texts.map((text, i) => ({ text, id: 'a' + i }))
        }
      ]
    });
  expect(question(['סֵפֶר', 'סָפַר']).ok).toBe(true);
  expect(question(['בַּ', 'בַּ']).ok).toBe(false);
});

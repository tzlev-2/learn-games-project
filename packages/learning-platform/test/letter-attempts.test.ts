import { expect, test } from 'bun:test';
import {
  batch,
  defaultActivities,
  fromTracker,
  learningEvents,
  planBatch,
  planContinuation,
  project,
  readCheckpoint,
  readStoredBatch,
  recover,
  restore,
  validLetterAttempt,
  type Batch,
  type Observation,
  type Result,
  type Snapshot
} from 'learning-platform';
import { letterCardIdsV1 } from '../../learning-evaluators/src/schemas/letter-board-v1';

const key = { workspaceId: 'w', learnerId: 'l', id: 's' };
const info = {
  schemaVersion: 1,
  gameId: 'find-letter-game',
  skillId: 'letter-recognition'
} as const;
const empty: Snapshot = { checkpoint: null, matches: [] };
const pack = (...events: Observation[]): Batch => ({ ...info, events });
const row = (revision: number, value: Batch) => ({
  revision,
  payload: { schemaVersion: 1, subject: 'device', receivedAt: 123, value }
});
function value<T>(result: Result<T>) {
  if (!result.ok) throw Error(result.reason);
  return result.value;
}

function attempt(sequence: number, changes: Observation['data'] = {}): Observation {
  return {
    id: 'e' + sequence,
    sequence,
    at: 100 * sequence,
    type: 'question.attempt',
    data: {
      question: 'q',
      target: 'ba',
      selected: 'b__hirik',
      correct: false,
      attempt: sequence,
      elapsedMs: 100 * sequence,
      boardVersion: 1,
      grid: '3x4',
      voice: true,
      board: JSON.stringify(['ba', 'b__hirik', 'g__none']),
      ...changes
    }
  };
}
function legacy(event: Observation): Observation {
  const { question, target, selected, correct, attempt, elapsedMs } = event.data;
  return { ...event, data: { question, target, selected, correct, attempt, elapsedMs } };
}
const first = attempt(1);
const retry = attempt(2);
const corrected = attempt(3, { selected: 'ba', correct: true });
const resume = (snapshot: Snapshot, input: Batch) =>
  planContinuation(key, snapshot, input, defaultActivities);
const replay = (...batches: Batch[]) =>
  restore(
    key.id,
    batches.map((b, i) => row(i + 1, b)),
    defaultActivities
  );

test('גם לוח של 16 המזהים הארוכים ביותר עובר מהטרקר באצווה מלאה', () => {
  const ids = [...letterCardIdsV1].sort((a, b) => b.length - a.length).slice(0, 16);
  const board = JSON.stringify(ids);
  const events = Array.from({ length: 100 }, (_, i) =>
    attempt(i + 1, { target: ids[0], selected: ids[1], grid: '4x4', board })
  );
  const signals = learningEvents(key.id, events);
  expect(signals.every(validLetterAttempt)).toBe(true);
  const input = value(fromTracker(key.id, info, signals, 1));
  expect(batch.allows(input)).toBe(true);
  expect(new TextEncoder().encode(JSON.stringify(input)).length).toBeLessThan(128 * 1024);
  expect(value(resume(empty, input)).write?.batch).toEqual(pack(...events));
});

test('המשך, שחזור ומסירות חוזרות משמרים סדר ותיקון אחד בלי ספירה כפולה', () => {
  const input = pack(retry, first, first);
  const start = value(resume(empty, input));
  expect(start.receipt).toEqual({ accepted: 2, duplicates: 1, nextSequence: 3 });
  expect(start.write?.batch).toEqual(pack(first, retry));
  const stream = value(replay(start.write!.batch))!;
  const checkpoint = value(recover(key, stream, 1));
  expect(checkpoint).toEqual(start.write!.checkpoint);
  expect(readCheckpoint(key, checkpoint)).toEqual({ ok: true, value: checkpoint });
  // האינדקס מחזיר ניסיון אחרון ושידור חוזר ישן, ללא הבטחת סדר.
  const snapshot = { checkpoint, matches: [retry, first] };
  const correction = pack(corrected, first, corrected);
  const next = value(resume(snapshot, correction));
  expect(next.receipt).toEqual({ accepted: 1, duplicates: 2, nextSequence: 4 });
  expect(next.write?.batch).toEqual(pack(corrected));
  expect(value(planBatch(key.id, stream, correction, defaultActivities))).toEqual({
    receipt: next.receipt,
    write: next.write!.batch
  });
  const restored = value(replay(start.write!.batch, next.write!.batch))!;
  expect(restored.events).toEqual([first, retry, corrected]);
  expect(project(key.id, restored, false, false)).toEqual({
    ...info,
    count: 3,
    metrics: { first: 0, count: 1, median: 0.1 }
  });
  const after = { checkpoint: next.write!.checkpoint, matches: [corrected, first] };
  expect(value(resume(after, correction))).toEqual({
    receipt: { accepted: 0, duplicates: 3, nextSequence: 4 }
  });
  expect(resume(after, pack(attempt(4)))).toEqual({ ok: false, reason: 'invalid' });
  expect(replay(pack(first, retry, corrected, attempt(4)))).toEqual({
    ok: false,
    reason: 'corrupt'
  });
});

test('שינוי תנאי השאלה או מספר הניסיון נדחה בתוך אצווה ובין אצוות', () => {
  const start = value(resume(empty, pack(first))).write!;
  const snapshot = { checkpoint: start.checkpoint, matches: [first] };
  const known = value(replay(start.batch));
  const invalid = { ok: false, reason: 'invalid' } as const;
  for (const bad of [
    attempt(2, { attempt: 1 }),
    attempt(2, { attempt: 3 }),
    attempt(2, { question: 'new' }),
    attempt(2, { target: 'g__none' }),
    attempt(2, { voice: false }),
    attempt(2, { grid: '4x4' }),
    attempt(2, { board: JSON.stringify(['b__hirik', 'ba', 'g__none']) }),
    attempt(2, { board: JSON.stringify(['ba', 'b__hirik']) }),
    legacy(retry)
  ]) {
    expect(resume(empty, pack(first, bad))).toEqual(invalid);
    expect(resume(snapshot, pack(first, bad))).toEqual(invalid);
    expect(planBatch(key.id, known, pack(bad), defaultActivities)).toEqual(invalid);
    expect(replay(pack(first), pack(bad))).toEqual({ ok: false, reason: 'corrupt' });
  }
  expect(resume(snapshot, pack(attempt(1, { voice: false })))).toMatchObject({
    reason: 'conflict'
  });
  expect(resume(snapshot, pack({ ...retry, id: first.id }))).toMatchObject({ reason: 'conflict' });
  expect(resume(snapshot, pack(corrected))).toMatchObject({ reason: 'gap', nextSequence: 2 });
  expect(resume(empty, pack(legacy(first), retry))).toEqual(invalid);
});

test('חוזה המכשיר סגור, שאלות עבר ומשחקים אחרים שומרים את הכללים המקוריים', () => {
  const old = legacy(attempt(1, { question: '', target: 'x', selected: 'y', correct: true }));
  const oldRetry = legacy({ ...old, id: 'old2', sequence: 2, data: { ...old.data, attempt: 2 } });
  expect(validLetterAttempt(learningEvents(key.id, [old])[0])).toBe(false);
  const pinned = { ...info, content: { id: 'collection', revision: 1 } };
  expect(resume(empty, { ...pinned, events: [first] }).ok).toBe(false);
  expect(replay({ ...pinned, events: [first] }).ok).toBe(false);
  expect(resume(empty, { ...pinned, events: [old] }).ok).toBe(true);
  for (const [gameId, skillId] of [
    ['lotto-game', 'pair-matching'],
    ['sort-cards-game', 'classification'],
    ['train-addition-game', 'addition']
  ]) {
    const other = { ...info, gameId, skillId };
    expect(resume(empty, { ...other, events: [first] }).ok).toBe(false);
    const result = value(resume(empty, { ...other, events: [old, oldRetry] }));
    expect(result.write?.checkpoint.activityVersion).toBe(1);
  }
  const { payload } = row(1, pack(old, oldRetry));
  const original = {
    subject: payload.subject,
    receivedAt: payload.receivedAt,
    value: payload.value
  };
  const restored = value(restore(key.id, [{ revision: 1, payload: original }], defaultActivities));
  expect(restored?.events).toEqual([old, oldRetry]);
  expect(original.value.events[0].data).not.toHaveProperty('board');
  const prior = {
    ...key,
    info,
    kind: 'question',
    schemaVersion: 1,
    activityVersion: 1,
    revision: 1,
    position: 2
  };
  const checkpoint = value(readCheckpoint(key, prior));
  const next = value(resume({ checkpoint, matches: [] }, pack(attempt(3, { attempt: 1 }))));
  expect(next.write?.checkpoint).toMatchObject({ activityVersion: 2, position: 3, revision: 2 });
  expect(prior.activityVersion).toBe(1);
  expect(readCheckpoint(key, { ...prior, activityVersion: 3 })).toEqual({
    ok: false,
    reason: 'future'
  });
  expect(readCheckpoint(key, { ...prior, activityVersion: 2, kind: 'assessment' }).ok).toBe(false);
});

test('גרסת לוח עתידית או נתונים פגומים אינם מתקבלים כשאלה היסטורית', () => {
  const future = pack(attempt(1, { boardVersion: 2 }));
  expect(readStoredBatch(row(1, future).payload)).toEqual({ ok: false, reason: 'future' });
  for (const boardVersion of [0, 1.5, '1']) {
    expect(readStoredBatch(row(1, pack(attempt(1, { boardVersion }))).payload)).toEqual({
      ok: false,
      reason: 'invalid'
    });
  }
  expect(replay(future)).toEqual({ ok: false, reason: 'future' });
  expect(resume(empty, future)).toEqual({ ok: false, reason: 'invalid' });
  const partial = { ...first, data: { ...legacy(first).data, board: first.data.board } };
  for (const event of [partial, attempt(1, { board: '[' }), attempt(1, { correct: true })]) {
    expect(resume(empty, pack(event))).toEqual({ ok: false, reason: 'invalid' });
    expect(replay(pack(event))).toEqual({ ok: false, reason: 'corrupt' });
    const checkpoint = value(resume(empty, pack(first))).write!.checkpoint;
    expect(resume({ checkpoint, matches: [event] }, pack(event))).toEqual({
      ok: false,
      reason: 'corrupt'
    });
  }
});

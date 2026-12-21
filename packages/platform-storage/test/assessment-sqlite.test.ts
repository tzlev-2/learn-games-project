import { it, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { repository } from '../src/assessment-sqlite-v1';
import type { Action } from 'learning-engine';
import { reading } from 'learning-engine/reading';
const start: Action = {
  type: 'assessment.start',
  data: { version: 1, curriculum: reading.id, seed: 123 }
};
it('isolates scopes and enforces replay, idempotency and expected revision in SQLite', () => {
  const db = new Database(':memory:');
  const store = repository(db, reading);
  const scope = { organization: 'a', learner: 'x', session: 's' };
  const e = { ...start, id: 'id', at: 10, session: 's' };
  expect(store.append(scope, 0, e).ok).toBe(true);
  expect(store.append(scope, 0, e).ok).toBe(true);
  expect(store.append(scope, 0, { ...e, id: 'different' })).toEqual({
    ok: false,
    reason: 'conflict'
  });
  expect(store.append(scope, 1, { ...e, id: 'different' })).toEqual({
    ok: false,
    reason: 'invalid'
  });
  expect(store.load({ ...scope, learner: 'y' })).toEqual({ ok: true, events: [] });
  expect(store.load({ ...scope, organization: 'b' })).toEqual({ ok: true, events: [] });
  const next = { type: 'assessment.pause', data: { step: 0 } };
  expect(store.append(scope, 1, { ...e, ...next, id: 'two' }).ok).toBe(true);
  expect(repository(db, reading).load(scope)).toMatchObject({
    ok: true,
    events: [e, { ...e, ...next, id: 'two' }]
  });
  db.close();
});

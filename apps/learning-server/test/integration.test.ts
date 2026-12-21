import { expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLearningTracker } from 'learning-kit/tracker';
import {
  fromTracker,
  defaultActivities,
  type Principal,
  type Key,
  type Resource
} from 'learning-platform';
import { memory } from 'platform-storage/memory';
import { sqlite } from 'platform-storage/sqlite';
import { services } from '../src/service';

const actor: Principal = {
  subject: 'local',
  workspaceId: 'demo',
  learners: ['a', 'b'],
  permissions: [
    'content.read',
    'content.publish',
    'learning.record',
    'learning.summary.read',
    'learning.events.read'
  ]
};
const key: Key = { workspaceId: 'demo', learnerId: 'a', id: 'session' };
const sheet = {
  schemaVersion: 1,
  expectedRevision: 0,
  title: 'Words',
  items: [{ type: 'word', id: 'w', text: 'מים' }]
};
const identity = {
  schemaVersion: 1 as const,
  gameId: 'find-letter-game',
  skillId: 'letter-recognition'
};

test('a real tracker question keeps original ids and retries across a SQLite restart', async () => {
  let local: unknown;
  const tracker = createLearningTracker({
    ...identity,
    learner: () => ({ id: 'a', name: 'A' }),
    storage: {
      async read() {
        return local;
      },
      async remove() {
        local = undefined;
      },
      async update(_key, fn) {
        local = fn(local);
      }
    }
  });
  await tracker.setTracking(true);
  const target = { id: 'a', display: 'A' };
  const q = tracker.startSession().startQuestion({ target });
  await q.recordAttempt({ id: 'b', display: 'B', elapsedMs: 700 });
  await q.recordAttempt({ ...target, elapsedMs: 2000 });
  const events = tracker.currentHistory()!.events!;
  const request = fromTracker(events[0].session, identity, events, 1);
  if (!request.ok) throw Error('missing events');
  expect(request.value.events[0].id).toBe(events[0].id);
  expect(fromTracker('other', identity, events, 1).ok).toBe(false);
  const dir = mkdtempSync(join(tmpdir(), 'learn-reopen-'));
  const file = join(dir, 'test.sqlite');
  const sessionKey = { ...key, id: events[0].session };
  let db = new Database(file);
  try {
    const before = services({ ...sqlite(db), now: () => 55 });
    expect((await before.write(actor, key, sheet)).ok).toBe(true);
    expect((await before.receive(actor, sessionKey, request.value)).ok).toBe(true);
    db.close();
    db = new Database(file);
    const stores = sqlite(db);
    const after = services(stores);
    expect(await after.receive(actor, sessionKey, request.value)).toMatchObject({
      ok: true,
      value: { duplicates: 2, accepted: 0 }
    });
    expect(await after.inspect(actor, sessionKey, false)).toMatchObject({
      value: { metrics: { first: 0, count: 1, median: 0.7 } }
    });
    expect(await after.read(actor, key)).toMatchObject({ value: { title: 'Words' } });
    expect(await stores.tracking.history(sessionKey)).toMatchObject({
      value: [{ payload: { subject: actor.subject, receivedAt: 55 } }]
    });
    for (const other of [
      { ...key, learnerId: 'b' },
      { ...key, workspaceId: 'second' }
    ]) {
      expect(await stores.content.get(other)).toEqual({ ok: true, value: null });
      expect(await stores.tracking.history({ ...other, id: events[0].session })).toEqual({
        ok: true,
        value: []
      });
    }
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});

test('references require an authorized provider and a matching learner', async () => {
  const image: Resource = { provider: 'symbols', key: 'test:one', version: 'release-1' };
  const input = { ...sheet, items: [{ ...sheet.items[0], image }] };
  const svc = services({
    ...memory(),
    media: async (a, scope, ref) =>
      a.workspaceId === scope.workspaceId &&
      scope.learnerId === 'a' &&
      ref.provider === 'symbols' &&
      ref.key === 'test:one'
  });
  expect((await svc.write(actor, key, input)).ok).toBe(true);
  expect(await svc.write(actor, { ...key, learnerId: 'b' }, input)).toEqual({
    ok: false,
    reason: 'forbidden'
  });
  expect(await svc.read(actor, key)).toMatchObject({ value: { items: input.items } });
  const unrelated = {
    schemaVersion: 1,
    gameId: 'wordys-game',
    skillId: 'spelling',
    content: { id: key.id, revision: 1 },
    events: [
      {
        id: 'one',
        sequence: 1,
        at: 1,
        type: 'word.started',
        data: { word: 'other', beginner: false }
      }
    ]
  };
  expect(await svc.receive(actor, key, unrelated)).toEqual({ ok: false, reason: 'invalid' });
});

test('extension requires no SQL or routing change, and history is independent of the client window', async () => {
  const svc = services({
    ...memory(),
    activities: (game, skill) =>
      game === 'custom' && skill === 'example'
        ? {
            accepts: (e) => e.type === 'practice',
            summarize: (events) => ({ total: events.length })
          }
        : defaultActivities(game, skill)
  });
  for (let offset = 0; offset <= 1000; offset += 100) {
    const events = Array.from({ length: offset === 1000 ? 1 : 100 }, (_, i) => ({
      sequence: offset + i + 1,
      id: 'e' + (offset + i),
      type: 'practice',
      at: 10,
      data: {}
    }));
    expect(
      (
        await svc.receive(actor, key, {
          schemaVersion: 1,
          gameId: 'custom',
          skillId: 'example',
          events
        })
      ).ok
    ).toBe(true);
  }
  expect(await svc.inspect(actor, key, false)).toMatchObject({
    value: { metrics: { total: 1001 } }
  });
});

test('corrupt or future data is never overwritten', async () => {
  const stores = memory();
  const svc = services({
    ...stores,
    tracking: {
      ...stores.tracking,
      resume: async () => ({ ok: true, value: null }),
      history: async () => ({ ok: true, value: [{ revision: 1, payload: { schemaVersion: 2 } }] })
    }
  });
  expect(
    await svc.receive(actor, key, {
      ...identity,
      events: [{ sequence: 1, id: 'one', at: 0, type: 'x', data: {} }]
    })
  ).toEqual({ ok: false, reason: 'future' });
  expect(await stores.tracking.history(key)).toEqual({ ok: true, value: [] });
});

test('storage failure during a write returns no receipt, retry can still succeed', async () => {
  const storage = memory();
  let failOnce = true;
  const svc = services({
    ...storage,
    tracking: {
      ...storage.tracking,
      async append(...args) {
        if (failOnce) {
          failOnce = false;
          return { ok: false, reason: 'storage' };
        }
        return storage.tracking.append(...args);
      }
    }
  });
  const data = {
    schemaVersion: 1,
    gameId: 'passcode-practice',
    skillId: 'recall',
    events: [{ id: 'x', sequence: 1, at: 1, type: 'recall.completed', data: { guided: true } }]
  };
  expect(await svc.receive(actor, key, data)).toEqual({ ok: false, reason: 'storage' });
  expect(await svc.inspect(actor, key, false)).toEqual({ ok: false, reason: 'not_found' });
  expect(await svc.receive(actor, key, data)).toMatchObject({ ok: true, value: { accepted: 1 } });
  expect(await svc.inspect(actor, key, false)).toMatchObject({ value: { count: 1 } });
});

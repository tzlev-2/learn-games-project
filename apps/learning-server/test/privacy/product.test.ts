import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { connectPostgresIdentity } from 'platform-storage/identity/postgres';
import { memory } from 'platform-storage/memory';
import { sqlite } from 'platform-storage/sqlite';
import { connectPostgres } from 'platform-storage/postgres';
import {
  fail,
  readStoredBatch,
  readStoredPublication,
  type StoredBatch
} from 'learning-platform';
import { privateResource } from '../../../../packages/learning-platform/src/media';
import { createProduct, type ProductOptions } from '../../src/product';
import { localMediaStore } from '../../src/media/local';
import { services } from '../../src/service';
import { start } from '../identity/fixture';
import { png } from '../media/fixtures';
import { batch, edition, privacyContract, provision } from './contract';

const day = 86_400_000;

async function isolated(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'lg-privacy-'));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true });
  }
}

function options(dir: string, db: Database): ProductOptions {
  return {
    ...sqlite(db),
    identity: sqliteIdentity(db),
    media: localMediaStore(dir),
    deviceLifetimeMs: null,
    now: () => start,
    async identify(req) {
      const subject = /^user=([a-z0-9-]+)$/.exec(req.headers.get('cookie') ?? '')?.[1];
      return subject ? { subject, email: subject + '@example.test' } : null;
    }
  };
}

function assertPurged(db: Database, learnerId: string) {
  for (const table of [
    'lg_content_v1',
    'lg_tracking_v1',
    'lg_tracking_positions_v1',
    'lg_tracking_checkpoints_v1'
  ])
    expect(db.query('SELECT 1 FROM ' + table + ' WHERE learner_id=?').all(learnerId)).toHaveLength(
      0
    );
  expect(
    db
      .query('SELECT 1 FROM lg_identity_v1 WHERE id=? OR learner_id=? OR instr(payload,?)>0')
      .all(learnerId, learnerId, learnerId)
  ).toHaveLength(0);
}

for (const provider of ['sqlite', 'memory', 'postgres']) {
  test.skipIf(provider === 'postgres' && !process.env.LG_TEST_POSTGRES)(
    'owner lifecycle, access, export and historical media on ' + provider,
    () =>
      isolated(async (dir) => {
        const db = new Database(':memory:');
        const config = options(dir, db);
        const close: Array<() => Promise<void>> = [];
        try {
          if (provider === 'memory') Object.assign(config, memory());
          if (provider === 'postgres') {
            const user = await connectPostgresIdentity(process.env.LG_TEST_POSTGRES!);
            close.push(user.close);
            const data = await connectPostgres(process.env.LG_TEST_POSTGRES!);
            close.push(data.close);
            Object.assign(config, data.stores, { identity: user.store });
          }
          const api = createProduct(config);
          const { scope } = await privacyContract(async (req) => api.fetch(req));
          if (provider === 'sqlite') assertPurged(db, scope.learnerId);
        } finally {
          db.close();
          for (const stop of close) await stop();
        }
      }),
    30_000
  );
}

test('interrupted erasure denies access, survives restart across separate providers and can resume', () =>
  isolated(async (dir) => {
    const file = join(dir, 'data.sqlite');
    let db = new Database(file);
    const tracking = memory().tracking;
    const initial = options(dir, db);
    try {
      const erased = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      const publish = initial.content.publish;
      let pause = false;
      const config = {
        ...initial,
        content: {
          ...initial.content,
          async publish(...args: Parameters<typeof publish>) {
            if (pause) {
              erased.resolve();
              await resume.promise;
            }
            return publish(...args);
          },
          eraseLearner: async () => fail('storage')
        },
        tracking
      };
      let app = createProduct(config);
      const { first, headers, call, w, scope, path, owner, remove } = await provision(async (req) =>
        app.fetch(req)
      );
      const target = first + '/content/lesson';
      const events = first + '/sessions/noon/events';
      await call(target, owner, 'PUT', edition);
      await call(events, headers, 'POST', batch);
      await call(path + '/retention', owner, 'PUT', { ...scope, retentionDays: 12 });
      pause = true;
      const late = call(first + '/content/delayed', owner, 'PUT', edition, 403);
      await erased.promise;
      await call(path + '/erase', owner, 'POST', remove, 503);
      await call('/v1/device', headers, 'GET', undefined, 401);
      await call(events, headers, 'POST', batch, 401);
      await call(target, owner, 'GET', undefined, 403);
      await call(path + '/export', owner, 'GET', undefined, 404);
      expect(await call<string[]>(w + '/pending-erasures', owner)).toEqual([scope.learnerId]);
      // משלימים לפני שהכותב שקיבל אישור בעבר מתעורר. הוא עדיין מחזיק חיבור נפרד.
      const reopened = new Database(file);
      try {
        app = createProduct({ ...options(dir, reopened), tracking });
        expect(await call<string[]>(w + '/pending-erasures', owner)).toEqual([scope.learnerId]);
        await call(path + '/erase', owner, 'POST', remove);
        resume.resolve();
        await late;
        assertPurged(reopened, scope.learnerId);
      } finally {
        reopened.close();
      }
      db.close();
      db = new Database(file);
      app = createProduct({ ...options(dir, db), tracking });
      await call(path + '/erase', owner, 'POST', remove);
      expect(await call<string[]>(w + '/pending-erasures', owner)).toEqual([]);
      const key = { ...scope, id: 'noon' };
      expect(await tracking.history(key)).toEqual({ ok: true, value: [] });
      await call(events, headers, 'POST', batch, 401);
      assertPurged(db, scope.learnerId);
    } finally {
      db.close();
    }
  }));

test('manual cleanup retains live sessions and assignments and prevents a delayed offline replay', () =>
  isolated(async (dir) => {
    const db = new Database(':memory:');
    try {
      let now = start;
      const config = { ...options(dir, db), now: () => now };
      const api = createProduct(config);
      const { first, call, scope, headers, path, owner, remove } = await provision(async (req) =>
        api.fetch(req)
      );
      const retention = path + '/retention';
      const clean = path + '/cleanup';
      const policy = { ...scope, retentionDays: 2 };
      const request = { ...policy, confirm: 'cleanup', before: start + day };
      await call(first + '/content/lesson', owner, 'PUT', edition);
      const old = first + '/sessions/old/events';
      await call(old, headers, 'POST', batch);
      await call(retention, owner, 'PUT', policy);
      await call(clean, owner, 'POST', request, 409);
      now += day;
      await call(first + '/sessions/boundary/events', headers, 'POST', batch);
      // מפגש בלי אוסף, עם השעון של המכשיר בעבר. בדיקת השירות המשותף בלתי תלויה בנתיב של המשחק.
      const key = { ...scope, id: 'letters' };
      const game = { schemaVersion: 1, gameId: 'find-letter-game', skillId: 'letter-recognition' };
      const event = {
        id: 'first',
        type: 'question.attempt',
        sequence: 1,
        at: 1,
        data: { question: 'q', target: 'a', selected: 'a', correct: true, attempt: 1, elapsedMs: 5 }
      };
      const actor = {
        subject: 'device',
        workspaceId: scope.workspaceId,
        learners: [scope.learnerId],
        permissions: ['learning.record' as const]
      };
      const received = await services({
        content: config.content,
        tracking: config.tracking,
        now: config.now
      }).receive(actor, key, { ...game, events: [event] });
      expect(received.ok).toBe(true);
      now += 2 * day;
      expect(await call(path, owner)).toMatchObject({
        sessions: 3,
        events: 5,
        before: request.before,
        eligible: 1
      });
      await call(retention, owner, 'PUT', { ...scope, retentionDays: null });
      await call(clean, owner, 'POST', request, 409);
      await call(retention, owner, 'PUT', policy);
      expect(await call(clean, owner, 'POST', request)).toEqual({ removed: 1 });
      expect(await call(clean, owner, 'POST', request)).toEqual({ removed: 0 });
      await call(old, headers, 'POST', batch, 409);
      await call('/v1/device', headers);
      expect(await call(path, owner)).toMatchObject({
        sessions: 2,
        events: 3,
        assignments: 1,
        eligible: 0
      });
      expect(await call(path + '/export', owner)).toMatchObject({
        sessions: [{ id: 'boundary' }, { id: 'letters', events: [event] }]
      });
      const stored: StoredBatch = {
        schemaVersion: 1,
        subject: 'device',
        receivedAt: now,
        value: { ...game, schemaVersion: 1, events: [event] }
      };
      await call(path + '/erase', owner, 'POST', remove);
      const denied = await config.tracking.append(key, 0, stored);
      expect(denied.ok && denied.value).toBe(false);
      assertPurged(db, scope.learnerId);
    } finally {
      db.close();
    }
  }));

test('in-flight device reads drop the body and private media stays blocked during a partial failure', () =>
  isolated(async (dir) => {
    const db = new Database(':memory:');
    try {
      const base = options(dir, db);
      const started = Promise.withResolvers<void>();
      const resume = Promise.withResolvers<void>();
      let pausing = false;
      const app = createProduct({
        ...base,
        content: {
          ...base.content,
          async get(key, revision) {
            const result = await base.content.get(key, revision);
            if (pausing) {
              started.resolve();
              await resume.promise;
            }
            return result;
          }
        },
        media: { ...base.media, remove: async () => fail('storage') }
      });
      const { first, headers, call, w, scope, path, owner, remove, cookie } = await provision(
        async (req) => app.fetch(req)
      );
      const upload = await app.request(w + '/media', {
        headers: { ...cookie(owner), 'content-type': 'image/png' },
        method: 'POST',
        body: png
      });
      const image = privateResource.assert((await upload.json()).value);
      const route = w + '/media/' + image.key + '/' + image.version;
      const backup = await base.media.read(scope.workspaceId, image);
      if (!backup.ok) throw Error('missing media fixture');
      const target = first + '/content/lesson';
      await call(target, owner, 'PUT', { ...edition, items: [{ ...edition.items[0], image }] });
      pausing = true;
      const read = call(target, headers, 'GET', undefined, 401);
      await started.promise;
      pausing = false;
      await call(path + '/erase', owner, 'POST', remove, 503);
      resume.resolve();
      await read;
      const before = await app.request(route, { headers: cookie(owner) });
      expect(before.status).toBe(404);
      await call(
        w + '/content/late',
        owner,
        'PUT',
        { ...edition, items: [{ ...edition.items[0], image }] },
        403
      );
      const recovery = createProduct(base);
      const completed = await recovery.request(path + '/erase', {
        method: 'POST',
        headers: { ...cookie(owner), 'content-type': 'application/json' },
        body: JSON.stringify(remove)
      });
      expect(completed.status).toBe(200);
      expect((await recovery.request(route, { headers: cookie(owner) })).status).toBe(404);
      // הדלי הוחזר מגיבוי בלי שורות ההקצאה. ידיעת ההפניה הישנה לא מספיקה לקריאה.
      expect(await base.media.create(backup.value)).toEqual({ ok: true, value: image });
      expect((await recovery.request(route, { headers: cookie(owner) })).status).toBe(404);
      assertPurged(db, scope.learnerId);
    } finally {
      db.close();
    }
  }));

test('all pages of assignment versions and sessions are included and deleted', () =>
  isolated(async (dir) => {
    const db = new Database(':memory:');
    try {
      const base = options(dir, db);
      const app = createProduct(base);
      const { scope, path, owner, call, remove } = await provision(async (req) => app.fetch(req));
      const value = {
        schemaVersion: 1 as const,
        title: 'One',
        items: [{ type: 'word' as const, id: 'w', text: 'one' }]
      };
      for (let i = 0; i < 101; i++) {
        const key = { ...scope, id: 'p' + i };
        const metadata = { schemaVersion: 1 as const, subject: 'internal', receivedAt: start };
        const assignment = await base.content.publish(key, 0, { ...metadata, value });
        expect(assignment.ok && assignment.value).toBe(true);
        const event = {
          id: 'e',
          type: 'word.started',
          sequence: 1,
          at: 1,
          data: { word: 'one', beginner: false }
        };
        const session = await base.tracking.append(key, 0, {
          ...metadata,
          value: {
            ...batch,
            schemaVersion: 1,
            content: { id: key.id, revision: 1 },
            events: [event]
          }
        });
        expect(session.ok && session.value).toBe(true);
      }
      expect(await call(path, owner)).toMatchObject({
        sessions: 101,
        assignments: 101,
        versions: 101,
        events: 101
      });
      const doc = await call<{ sessions: unknown[]; assignments: unknown[] }>(
        path + '/export',
        owner
      );
      expect(doc.sessions).toHaveLength(101);
      expect(doc.assignments).toHaveLength(101);
      await call(path + '/erase', owner, 'POST', remove);
      assertPurged(db, scope.learnerId);
    } finally {
      db.close();
    }
  }));

test.skipIf(!process.env.LG_TEST_POSTGRES)(
  'reapply completed erasure to an isolated pre-deletion recovery copy on another provider',
  () =>
    isolated(async (dir) => {
      const db = new Database(':memory:');
      const pg = await connectPostgres(process.env.LG_TEST_POSTGRES!);
      try {
        const current = options(dir, db);
        let app = createProduct(current);
        const { first, headers, call, scope, path, owner, remove } = await provision(async (req) =>
          app.fetch(req)
        );
        await call(first + '/content/lesson', owner, 'PUT', edition);
        await call(first + '/sessions/s/events', headers, 'POST', batch);
        const sessionKey = { ...scope, id: 's' };
        const lessonKey = { ...scope, id: 'lesson' };
        const originalSession = await current.tracking.history(sessionKey);
        const originalLesson = await current.content.get(lessonKey);
        if (!originalSession.ok || !originalLesson.ok || !originalLesson.value)
          throw Error('missing fixture');
        const session = readStoredBatch(originalSession.value[0].payload);
        const content = readStoredPublication(originalLesson.value.payload);
        if (!session.ok || !content.ok) throw Error('invalid fixture');
        await call(path + '/erase', owner, 'POST', remove);
        // מדמים שחזור לגיבוי ישן כשהזהויות ומצב המחיקה העדכני נשמרו.
        const copy = pg.stores;
        expect(await copy.content.publish(lessonKey, 0, content.value)).toEqual({
          ok: true,
          value: true
        });
        expect(await copy.tracking.append(sessionKey, 0, session.value)).toEqual({
          ok: true,
          value: true
        });
        app = createProduct({ ...current, ...copy });
        await call('/v1/device', headers, 'GET', undefined, 401);
        await call(first + '/sessions/s/events', owner, 'GET', undefined, 403);
        await call(path + '/export', owner, 'GET', undefined, 404);
        await call(path + '/erase', owner, 'POST', remove);
        expect(await copy.content.get(lessonKey)).toEqual({ ok: true, value: null });
        expect(await copy.tracking.history(sessionKey)).toEqual({ ok: true, value: [] });
      } finally {
        db.close();
        await pg.close();
      }
    }),
  30000
);

test('invalid input, mismatched scope and a missing provider capability do not start an erasure', () =>
  isolated(async (dir) => {
    const db = new Database(':memory:');
    try {
      const current = options(dir, db);
      // הדמיית מתאם חיצוני ישן שאינו מממש עדיין את חוזה המחיקה.
      Reflect.deleteProperty(current.tracking, 'eraseLearner');
      const app = createProduct(current);
      const { path, call, owner, remove, w, scope, cookie, headers } = await provision(
        async (req) => app.fetch(req)
      );
      const target = path + '/erase';
      await call(target, owner, 'POST', remove, 422);
      await call(target, { ...cookie(owner), ...headers }, 'POST', remove, 401);
      await call(target, owner, 'POST', { ...remove, unexpected: 'x'.repeat(5000) }, 413);
      for (const [mime, body] of [
        ['application/json', '{'],
        ['text/plain', JSON.stringify(remove)]
      ]) {
        const response = await app.request(target, {
          method: 'POST',
          headers: { ...cookie(owner), 'content-type': mime },
          body
        });
        expect(response.status).toBe(400);
      }
      await call(
        path + '/retention',
        owner,
        'PUT',
        { ...scope, learnerId: 'another', retentionDays: 5 },
        400
      );
      expect(await call<string[]>(w + '/pending-erasures', owner)).toEqual([]);
      expect(await call(path, owner)).toMatchObject({ retentionDays: null });
      await call('/v1/device', headers);
    } finally {
      db.close();
    }
  }));

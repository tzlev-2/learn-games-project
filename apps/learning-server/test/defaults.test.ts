import { expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { ok, type Head } from 'learning-platform';
import { defaultCollections } from 'learning-platform/defaults';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { createProduct } from '../src/product';
import { deviceContent } from '../src/defaults';
import { limits } from '../src/identity/limits';
import { start } from './identity/fixture';
import { batch, edition, provision } from './privacy/contract';

const defaults = defaultCollections.map(({ id, data }) => ({ id, revision: data.revision }));
const [{ id: sweets, data: candy }] = defaultCollections;

function product(db: Database) {
  return createProduct({
    ...sqlite(db),
    identity: sqliteIdentity(db),
    // האוספים המוכנים אינם מכילים קבצים, ולכן גם הבדיקה אינה פונה למאגר.
    media: { create: unused, read: unused, remove: unused },
    deviceLifetimeMs: null,
    now: () => start,
    async identify(req) {
      const subject = /^user=([a-z0-9-]+)$/.exec(req.headers.get('cookie') ?? '')?.[1];
      return subject ? { subject, email: subject + '@example.test' } : null;
    }
  });
}
async function unused(): Promise<never> {
  throw new Error('media');
}

async function classroom(run: (room: Awaited<ReturnType<typeof provision>>) => Promise<void>) {
  const db = new Database(':memory:');
  try {
    const app = product(db);
    await run(await provision(async (req) => app.fetch(req)));
  } finally {
    db.close();
  }
}

test('תלמיד חדש מקבל את כל האוספים המוכנים בלי הקצאה ובלי עותקים', () =>
  classroom(async ({ first, second, w, owner, headers, call }) => {
    expect(await call<Head[]>(first + '/content', headers)).toEqual(defaults);
    expect(await call<unknown>(first + '/content/' + sweets + '?revision=1', headers)).toEqual(
      candy
    );
    expect(await call<unknown>(first + '/content/' + sweets, headers)).toEqual(candy);
    await call(first + '/content/' + sweets + '?revision=2', headers, 'GET', undefined, 404);
    await call(first + '/content/default-missing', headers, 'GET', undefined, 404);
    // המורה רואה הקצאות וספרייה אישית בלבד. את האוספים המוכנים מוסיף הממשק.
    for (const path of [w, first, second])
      expect(await call<Head[]>(path + '/content', owner)).toEqual([]);
    // תוכן קבוע. אי אפשר לפרסם במקומו או להקצות לתוכו.
    for (const path of [w, first])
      await call(path + '/content/' + sweets, owner, 'PUT', edition, 403);
    const copy = { schemaVersion: 1, expectedRevision: 0, source: { id: sweets, revision: 1 } };
    await call(first + '/content/' + sweets + '/assign', owner, 'POST', copy, 403);
  }));

test('הסתרה והחזרה חלות על תלמיד אחד, על אוסף מוכן ועל אוסף של המורה', () =>
  classroom(async ({ first, second, owner, headers, call }) => {
    const hide = (path: string, ids: string[], hidden: boolean) =>
      call<string[]>(path + '/visibility', owner, 'PUT', { ids, hidden });
    const shown = async () => (await call<Head[]>(first + '/content', headers)).map((c) => c.id);
    await call(first + '/content/lesson', owner, 'PUT', edition);
    const all = ['lesson', ...defaults.map((c) => c.id)];
    expect(await call<string[]>(first + '/visibility', owner)).toEqual([]);
    expect(await shown()).toEqual(all);
    expect(await hide(first, [sweets, 'lesson'], true)).toEqual([sweets, 'lesson']);
    // הסתרה חוזרת אינה מכפילה, ותלמיד אחר אינו מושפע.
    expect(await hide(first, [sweets], true)).toEqual([sweets, 'lesson']);
    expect(await call<string[]>(second + '/visibility', owner)).toEqual([]);
    expect(await shown()).toEqual(all.slice(2));
    // ההקצאה עצמה נשארת אצל המורה.
    expect(await call<Head[]>(first + '/content', owner)).toEqual([{ id: 'lesson', revision: 1 }]);
    expect(await hide(first, ['lesson'], false)).toEqual([sweets]);
    expect(await shown()).toEqual(all.filter((id) => id !== sweets));
    expect(await hide(first, [sweets, 'never-hidden'], false)).toEqual([]);
    expect(await shown()).toEqual(all);
  }));

test('רק בעל הסביבה מסתיר, ורק בבקשה תקינה', () =>
  classroom(async (room) => {
    const { first, students, a, owner, guest, other, headers, invite, acceptPath, call } = room;
    const path = first + '/visibility';
    const body = { ids: [sweets], hidden: true };
    const { token } = await invite(first, 'typing', start + 60_000);
    await call(acceptPath, guest, 'POST', { token });
    for (const [who, status] of [
      [guest, 403],
      [other, 403],
      [headers, 401],
      [null, 401]
    ] as const) {
      await call(path, who, 'GET', undefined, status);
      await call(path, who, 'PUT', body, status);
    }
    const foreign = await call('/v1/workspaces', owner, 'POST', { name: 'Else', kind: 'personal' });
    const crossed = '/v1/workspaces/' + foreign.id + '/learners/' + a.id + '/visibility';
    await call(crossed, owner, 'PUT', body, 404);
    await call(students + '/missing/visibility', owner, 'GET', undefined, 404);
    for (const bad of [
      {},
      { ids: [], hidden: true },
      { ids: [''], hidden: true },
      { ids: ['a/b'], hidden: true },
      { ids: [sweets], hidden: 1 },
      { ids: [sweets] },
      { ...body, learnerId: a.id },
      { ids: Array.from({ length: 21 }, (_, i) => 'c' + i), hidden: true }
    ])
      await call(path, owner, 'PUT', bad, 400);
    expect(await call<string[]>(path, owner)).toEqual([]);
  }));

test('שינויים מקבילים אינם דורסים זה את זה', () =>
  classroom(async ({ first, owner, send, call }) => {
    const path = first + '/visibility';
    const ids = defaults.map((c) => c.id);
    let waiting = ids;
    // שתי לשוניות או יותר. מי שנדחה מנסה שוב, ואף בחירה שאושרה אינה אובדת.
    while (waiting.length) {
      const results = await Promise.all(
        waiting.map((id) => send(path, owner, 'PUT', { ids: [id], hidden: true }))
      );
      expect(results.every((r) => r.status === 200 || r.status === 409)).toBe(true);
      const saved = await call<string[]>(path, owner);
      waiting.forEach((id, i) => {
        if (results[i].status === 200) expect(saved).toContain(id);
      });
      waiting = waiting.filter((_, i) => results[i].status !== 200);
    }
    expect((await call<string[]>(path, owner)).sort()).toEqual([...ids].sort());
  }));

test('דיווח על אוסף מוכן מתקבל גם אחרי שהוסתר, אבל רק על מילה שבו', () =>
  classroom(async ({ first, owner, headers, call }) => {
    const word = candy.items[0];
    if (word.type !== 'word') throw new Error('word');
    const report = (text: string, content = { id: sweets, revision: 1 }) => ({
      ...batch,
      content,
      events: batch.events.map((event) => ({ ...event, data: { ...event.data, word: text } }))
    });
    const path = (id: string) => first + '/sessions/' + id + '/events';
    await call(path('early'), headers, 'POST', report(word.text));
    await call(first + '/visibility', owner, 'PUT', { ids: [sweets], hidden: true });
    await call(path('late'), headers, 'POST', report(word.text));
    await call(path('foreign'), headers, 'POST', report('מילה זרה'), 400);
    await call(
      path('unknown'),
      headers,
      'POST',
      report(word.text, { id: sweets, revision: 2 }),
      404
    );
    expect(
      (await call<Head[]>(first + '/sessions', owner)).map((session) => session.id).sort()
    ).toEqual(['early', 'late']);
    const summary = await call(first + '/sessions/late/summary', owner);
    expect(summary.content).toEqual({ id: sweets, revision: 1 });
  }));

test('הסתרה אינה נספרת כפרסום', () =>
  classroom(async ({ first, owner, call }) => {
    for (let i = 0; i <= limits.publicationsPerDay; i++)
      await call(first + '/visibility', owner, 'PUT', { ids: [sweets], hidden: i % 2 === 0 });
    await call(first + '/content/lesson', owner, 'PUT', edition);
  }));

test('דפדוף מחזיר כל אוסף גלוי פעם אחת גם כשיש מאות הקצאות והסתרות', async () => {
  const scope = { workspaceId: 'w', learnerId: 'l' };
  for (const total of [0, 81, 82, 83, 99, 100, 101, 182, 200, 250]) {
    for (const concealed of [0, 1, 60, 100]) {
      const ids = Array.from({ length: total }, (_, i) => 'words-' + String(i).padStart(4, '0'));
      const rows = ids.map((id) => ({ id, revision: 1 }));
      const hidden = [...ids.slice(0, concealed), defaults[3].id];
      const list = deviceContent(
        {
          ...sqlite(new Database(':memory:')).content,
          list: async (_scope, after = '') => ok(rows.filter((r) => r.id > after).slice(0, 100))
        },
        {
          ...sqliteIdentity(new Database(':memory:')),
          get: async () => ok({ revision: 1, value: { hidden } }) as never
        }
      );
      const found: Head[] = [];
      for (;;) {
        const page = await list(scope, found.at(-1)?.id);
        if (!page.ok) throw new Error(page.reason);
        found.push(...page.value);
        expect(page.value.length).toBeLessThanOrEqual(100);
        if (page.value.length < 100) break;
      }
      expect(found).toEqual([...rows, ...defaults].filter(({ id }) => !hidden.includes(id)));
    }
  }
});

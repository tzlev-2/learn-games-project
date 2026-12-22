import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { tables } from 'platform-storage/migration';
import { activity, attempt, letterFixture } from './letter-fixture';

test('דוח זיהוי מצרפי ושמירת סדר בפירוט, לצד מפגש איות לאותו תלמיד', async () => {
  const db = new Database(':memory:');
  try {
    const { api, first, second, send, grant, miss, correction, updatedAt } =
      await letterFixture(db);
    const { call, guest, other, owner } = api;
    const list = first + '/sessions';
    const letters = list + '/letters';
    const summary = letters + '/summary';
    const details = letters + '/events';
    const { claimToken, code } = await api.pairing();
    await call(first + '/devices', owner, 'POST', { code });
    const device = await call<{ token: string }>(api.claimPath, null, 'POST', { claimToken });
    for (const path of [list, summary, details]) {
      await call(path, null, 'GET', undefined, 401);
      await call(path, other, 'GET', undefined, 403);
      await call(path, api.bearer(device.token), 'GET', undefined, 403);
    }
    expect(await send('letters', [miss, correction])).toEqual({
      accepted: 0,
      duplicates: 2,
      nextSequence: 4
    });
    const revokeSummary = await grant('summary');
    await call(list + '?after=bad%20cursor', guest, 'GET', undefined, 400);
    await call(list + '/missing/summary', guest, 'GET', undefined, 404);
    expect(await call<unknown[]>(list, guest)).toEqual([
      { id: 'letters', revision: 2 },
      { id: 'words', revision: 1 }
    ]);
    expect(await call<unknown[]>(list + '?after=letters', guest)).toEqual([
      { id: 'words', revision: 1 }
    ]);
    const expected = {
      ...activity,
      updatedAt,
      evaluatorVersion: 1,
      count: 3,
      metrics: { count: 2, first: 50, median: 1 },
      letters: {
        schemaVersion: 1,
        legacy: 0,
        medianMs: 1000,
        groups: [
          {
            target: 'ba',
            contrast: 'both',
            ambiguous: false,
            size: 6,
            grid: '2x3',
            voice: true,
            questions: 2,
            firstCorrect: 1,
            errors: 1,
            corrected: 1
          }
        ],
        confusions: [{ target: 'ba', choice: 'b__hirik', count: 1 }]
      }
    };
    expect(await call(summary, guest)).toEqual(expected);
    expect(await call(summary, owner)).toEqual(expected);
    await call(details, guest, 'GET', undefined, 403);
    const spelling = await call(list + '/words/summary', guest);
    expect(spelling).toMatchObject({ correctedWords: 0, metrics: { started: 1, completed: 1 } });
    expect(spelling).not.toHaveProperty('letters');
    await call(list + '/words/events', guest, 'GET', undefined, 403);

    const revokeEvents = await grant('events');
    for (const path of [list, summary, details]) {
      await call(path.replace(first, second), guest, 'GET', undefined, 403);
      await call(
        path.replace(/workspaces\/[^/]+/, 'workspaces/other'),
        guest,
        'GET',
        undefined,
        403
      );
    }
    expect(await call(details, guest)).toEqual({
      ...activity,
      events: [miss, correction, attempt(3, 'another', 1, 'ba')],
      redacted: false
    });
    const edits = list + '/words/events';
    expect(await call(edits, guest)).toMatchObject({ redacted: true });
    expect(JSON.stringify(await call(edits, guest))).not.toContain('word.edit');
    const revokeTyping = await grant('typing');
    expect(JSON.stringify(await call(edits, guest))).toContain('word.edit');
    await revokeTyping();
    await revokeEvents();
    await call(details, guest, 'GET', undefined, 403);
    expect(await call(summary, guest)).toEqual(expected);
    await revokeSummary();
    await call(summary, guest, 'GET', undefined, 403);
  } finally {
    db.close();
  }
});

test('עמוד מפגשים מלא, המשך הדפדוף ומפגשי עבר ללא זליגת טקסט חופשי', async () => {
  const db = new Database(':memory:');
  try {
    const { api, first, grant, send } = await letterFixture(db);
    await grant('summary');
    const sessions = first + '/sessions';
    const legacy = {
      ...attempt(1, 'private', 1, 'ga'),
      data: {
        question: 'private',
        target: 'historical-target',
        selected: 'other',
        correct: false,
        attempt: 1,
        elapsedMs: 500
      }
    };
    for (let i = 0; i < 99; i++) await send('archive-' + i, [legacy]);
    const page = await api.call<{ id: string }[]>(sessions, api.guest);
    expect(page.length).toBe(100);
    expect(await api.call<unknown[]>(sessions + '?after=' + page.at(-1)!.id, api.guest)).toEqual([
      { id: 'words', revision: 1 }
    ]);
    const result = await api.call(sessions + '/archive-0/summary', api.guest);
    expect(result.letters).toEqual({
      schemaVersion: 1,
      legacy: 1,
      groups: [],
      confusions: [],
      medianMs: null
    });
    expect(JSON.stringify(result)).not.toMatch(/historical-target|private|other/);
  } finally {
    db.close();
  }
});

test('לוח ששונה בניסיון תיקון עוצר שחזור מלא בלי למסור דוח חלקי', async () => {
  const db = new Database(':memory:');
  try {
    const { api, first, grant } = await letterFixture(db);
    await grant('events');
    db.run(
      `UPDATE ${tables.tracking}
       SET payload = json_set(payload, '$.value.events[0].data.board', ?)
       WHERE stream_id = 'letters' AND revision = 2`,
      ['["ga","ba","b__hirik","b__none","da","g__none"]']
    );
    for (const suffix of ['summary', 'events']) {
      const path = first + '/sessions/letters/' + suffix;
      expect(await api.send(path, api.guest)).toEqual({
        status: 500,
        reason: 'corrupt',
        value: undefined
      });
    }
    expect(await api.call(first + '/sessions/words/summary', api.guest)).toMatchObject({
      gameId: 'wordys-game'
    });
  } finally {
    db.close();
  }
});

import assert from 'node:assert/strict';

export const workspace = 'test-' + crypto.randomUUID();
const learner = 'student';
const tokens = {
  teacher: crypto.randomUUID(),
  device: crypto.randomUUID(),
  summary: crypto.randomUUID(),
  reader: crypto.randomUUID()
};
const actor = (subject: keyof typeof tokens, permissions: string[]) => ({
  token: tokens[subject],
  actor: { subject, workspaceId: workspace, learners: [learner], permissions }
});
export const access = JSON.stringify([
  actor('teacher', [
    'library.read',
    'library.publish',
    'content.read',
    'content.publish',
    'learning.summary.read',
    'learning.events.read',
    'learning.typing.read'
  ]),
  actor('device', ['content.read', 'learning.record']),
  actor('summary', ['learning.summary.read']),
  actor('reader', ['learning.events.read'])
]);

const word = { id: 'w1', type: 'word', text: 'מים', vocalizedText: 'מַיִם' };
const choice = {
  id: 'q1',
  type: 'choice',
  prompt: 'בחרו',
  options: [
    { id: 'one', text: 'מָ' },
    { id: 'two', text: 'מִ' }
  ],
  correctId: 'two'
};
const sheet = { schemaVersion: 1, expectedRevision: 0, title: 'מילים', items: [word, choice] };
const signal = { word: 'מים', beginner: false };
const events = [
  { id: 'a', sequence: 1, at: 1, type: 'word.started', data: signal },
  {
    id: 'b',
    sequence: 2,
    at: 2,
    type: 'word.edit',
    data: {
      word: 'מים',
      position: 1,
      added: 'ט',
      removed: '',
      errorAt: 1,
      blocked: false,
      source: 'virtual'
    }
  },
  { id: 'c', sequence: 3, at: 3, type: 'word.error', data: signal },
  { id: 'd', sequence: 4, at: 4, type: 'word.completed', data: signal }
];
const pack = {
  schemaVersion: 1,
  gameId: 'wordys-game',
  skillId: 'spelling',
  content: { id: 'words', revision: 1 },
  events
};
const base = '/v1/workspaces/' + workspace;
const target = base + '/learners/' + learner;
const shared = base + '/content/base';
const personal = target + '/content/words';
const session = target + '/sessions/day-one';
const stream = session + '/events';

export async function contract(fetch: (req: Request) => Promise<Response>) {
  async function send(
    path: string,
    who: keyof typeof tokens | 'guest',
    method = 'GET',
    data?: unknown,
    status = 200
  ) {
    const res = await fetch(
      new Request('http://localhost' + path, {
        method,
        headers: {
          authorization: 'Bearer ' + (who === 'guest' ? 'invalid' : tokens[who]),
          'content-type': 'application/json'
        },
        body: data === undefined ? undefined : JSON.stringify(data)
      })
    );
    // אותו בודק קורא תשובות מכמה נתיבים. מבנה התוצאה נבדק בכל תרחיש בנפרד.
    const result = (await res.json()) as { value: any; ok: boolean; reason?: string };
    assert.equal(res.status, status, [path, who, method, JSON.stringify(result)].join(' '));
    assert.equal(result.ok, status === 200);
    if (status !== 200) assert.equal(result.value, undefined);
    return status === 200 ? result.value : result;
  }
  await send(shared, 'guest', 'GET', undefined, 401);
  await send(shared, 'device', 'GET', undefined, 403);
  await send(personal.replace(workspace, 'other'), 'teacher', 'GET', undefined, 403);
  await send(personal.replace('/student/', '/other/'), 'teacher', 'GET', undefined, 403);
  await send(personal, 'teacher', 'GET', undefined, 404);
  await send(shared, 'teacher', 'PUT', { ...sheet, items: [word, word] }, 400);
  await send(
    shared,
    'teacher',
    'PUT',
    { ...sheet, items: [{ ...choice, correctId: 'none' }] },
    400
  );
  await send(shared, 'teacher', 'PUT', { ...sheet, admin: true }, 400);
  await send(
    shared,
    'teacher',
    'PUT',
    { ...sheet, items: [{ ...word, image: { provider: 'unknown', key: 'key', version: '1' } }] },
    403
  );
  await send(shared, 'teacher', 'PUT', { ...sheet, title: 'a'.repeat(140000) }, 413);
  assert.equal((await send(shared, 'teacher', 'PUT', sheet)).revision, 1);
  await send(shared, 'teacher', 'PUT', sheet, 409);
  const assign = {
    schemaVersion: 1,
    expectedRevision: 0,
    source: { id: 'base', revision: 1 },
    omit: ['q1'],
    replace: [{ ...word, spokenText: 'מַיִם' }]
  };
  await send(personal + '/assign', 'device', 'POST', assign, 403);
  await send(personal + '/assign', 'teacher', 'POST', { ...assign, omit: ['w1'] }, 400);
  await send(personal + '/assign', 'teacher', 'POST', assign);
  const edited = { ...sheet, expectedRevision: 1, title: 'עדכון' };
  const parallel = await Promise.all(
    [edited, { ...edited, title: 'אחר' }].map((data) =>
      fetch(
        new Request('http://localhost' + shared, {
          method: 'PUT',
          headers: {
            authorization: 'Bearer ' + tokens.teacher,
            'content-type': 'application/json'
          },
          body: JSON.stringify(data)
        })
      )
    )
  );
  assert.deepEqual(parallel.map((r) => r.status).sort(), [200, 409]);
  const original = await send(shared + '?revision=1', 'teacher');
  assert.equal(original.title, sheet.title);
  assert.deepEqual(original.items, [word, choice]);
  assert.equal(
    original.items[1].options.find((o: { id: string }) => o.id === original.items[1].correctId)
      .text,
    'מִ'
  );
  assert.equal((await send(shared, 'teacher')).revision, 2);
  assert.deepEqual((await send(personal, 'device')).items, assign.replace);
  assert.deepEqual(await send(target + '/content', 'device'), [{ id: 'words', revision: 1 }]);
  await send(personal, 'teacher', 'PUT', edited);
  assert.equal((await send(personal + '?revision=1', 'device')).title, sheet.title);

  await send(stream, 'teacher', 'POST', pack, 403);
  await send(stream, 'device', 'POST', { ...pack, content: { id: 'words', revision: 3 } }, 404);
  await send(stream, 'device', 'POST', { ...pack, gameId: 'unknown' }, 422);
  await send(
    stream,
    'device',
    'POST',
    { ...pack, events: [events[0], { ...events[1], type: 'bad' }] },
    400
  );
  assert.deepEqual(await send(target + '/sessions', 'summary'), []);
  await send(
    stream,
    'device',
    'POST',
    { ...pack, events: [events[0], { ...events[0], id: 'dup' }] },
    409
  );
  await send(
    stream,
    'device',
    'POST',
    { ...pack, events: [{ ...events[0], data: { ...signal, word: 'other' } }] },
    400
  );
  const gap = await send(stream, 'device', 'POST', { ...pack, events: [events[1]] }, 409);
  assert.deepEqual(gap, { ok: false, reason: 'gap', nextSequence: 1 });
  const first = { ...pack, events: [events[1], events[0]] };
  const race = await Promise.all([
    send(stream, 'device', 'POST', first),
    send(stream, 'device', 'POST', first)
  ]);
  assert.deepEqual(race.map((r) => r.accepted).sort(), [0, 2]);
  assert.deepEqual(await send(stream, 'device', 'POST', pack), {
    accepted: 2,
    duplicates: 2,
    nextSequence: 5
  });
  const retry = await send(stream, 'device', 'POST', { ...pack, events: events.toReversed() });
  assert.equal(retry.duplicates, 4);
  await send(stream, 'device', 'POST', { ...pack, events: [{ ...events[0], sequence: 5 }] }, 409);
  await send(stream, 'device', 'POST', { ...pack, events: [{ ...events[0], at: 99 }] }, 409);
  await send(stream, 'device', 'POST', { ...pack, content: { id: 'words', revision: 2 } }, 409);
  await send(stream, 'device', 'GET', undefined, 403);
  await send(stream, 'summary', 'GET', undefined, 403);
  const summary = await send(session + '/summary', 'summary');
  assert.equal(summary.content.revision, 1);
  assert.deepEqual(summary.metrics, { started: 1, hints: 0, errors: 1, completed: 1 });
  assert.equal(JSON.stringify(summary).includes('ט'), false);
  assert.deepEqual((await send(stream, 'teacher')).events, events);
  const limited = await send(stream, 'reader');
  assert.equal(limited.redacted, true);
  assert.deepEqual(
    limited.events.map((e: { id: string }) => e.id),
    ['a', 'c', 'd']
  );
  assert.equal(JSON.stringify(limited).includes('ט'), false);
  const baseline = target + '/sessions/baseline';
  const start = {
    id: 's',
    sequence: 1,
    at: 1,
    type: 'assessment.start',
    data: { version: 1, seed: 1, curriculum: 'he-reading-v1' }
  };
  const check = {
    schemaVersion: 1,
    gameId: 'find-letter-game',
    skillId: 'reading-baseline',
    events: [start]
  };
  await send(baseline + '/events', 'device', 'POST', check);
  await send(
    baseline + '/events',
    'device',
    'POST',
    { ...check, events: [{ ...start, id: 's2', sequence: 2 }] },
    400
  );
  assert.equal((await send(baseline + '/summary', 'teacher')).metrics.length, 5);
  await send(
    target + '/sessions/pass/events',
    'device',
    'POST',
    {
      schemaVersion: 1,
      gameId: 'passcode-practice',
      skillId: 'recall',
      events: [
        { id: '1', sequence: 1, at: 1, type: 'recall.error', data: { guided: false, digit: '5' } }
      ]
    },
    400
  );
  await send(
    target + '/sessions/renamed/events',
    'device',
    'POST',
    {
      schemaVersion: 1,
      gameId: 'find-letter-game',
      skillId: 'letter-recognition',
      events: [
        {
          id: 'one',
          sequence: 1,
          at: 1,
          type: 'question.attempt',
          data: {
            question: 'q',
            target: 'a',
            selected: 'a',
            correct: true,
            attempt: 2,
            elapsedMs: 1
          }
        }
      ]
    },
    400
  );
  assert.deepEqual(
    (await send(target + '/sessions?after=baseline', 'teacher')).map((h: { id: string }) => h.id),
    ['day-one']
  );
}

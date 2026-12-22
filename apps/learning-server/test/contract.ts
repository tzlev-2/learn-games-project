import assert from 'node:assert/strict';
import type { Observation } from 'learning-platform';

export const workspace = 'test-' + crypto.randomUUID();
const otherWorkspace = workspace + '-other';
const learner = 'student';
const tokens = {
  teacher: crypto.randomUUID(),
  device: crypto.randomUUID(),
  summary: crypto.randomUUID(),
  reader: crypto.randomUUID(),
  peer: crypto.randomUUID(),
  neighbor: crypto.randomUUID()
};
const actor = (
  subject: keyof typeof tokens,
  permissions: string[],
  workspaceId = workspace,
  learnerId = learner
) => ({
  token: tokens[subject],
  actor: { subject, workspaceId, learners: [learnerId], permissions }
});
const trackingPermissions = ['learning.record', 'learning.events.read'];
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
  actor('reader', ['learning.events.read']),
  actor('peer', trackingPermissions, workspace, 'peer'),
  actor('neighbor', trackingPermissions, otherWorkspace)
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
const spelling = {
  schemaVersion: 1,
  gameId: 'wordys-game',
  skillId: 'spelling',
  content: { id: 'words', revision: 1 }
};
const pack = { ...spelling, events };
const base = '/v1/workspaces/' + workspace;
const target = base + '/learners/' + learner;
const shared = base + '/content/base';
const personal = target + '/content/words';
const session = target + '/sessions/day-one';
const stream = session + '/events';

type Fetch = (req: Request) => Promise<Response>;
type Client = ReturnType<typeof createClient>;
type Caller = keyof typeof tokens | 'guest';

function createClient(fetch: Fetch) {
  function request(path: string, who: Caller, method: string, data?: unknown) {
    return fetch(
      new Request('http://localhost' + path, {
        method,
        headers: {
          authorization: 'Bearer ' + (who === 'guest' ? 'invalid' : tokens[who]),
          'content-type': 'application/json'
        },
        body: data === undefined ? undefined : JSON.stringify(data)
      })
    );
  }
  async function send(path: string, who: Caller, method = 'GET', data?: unknown, status = 200) {
    const res = await request(path, who, method, data);
    // אותו בודק קורא תשובות מכמה נתיבים. מבנה התוצאה נבדק בכל תרחיש בנפרד.
    const result = (await res.json()) as { value: any; ok: boolean; reason?: string };
    assert.equal(res.status, status, [path, who, method, JSON.stringify(result)].join(' '));
    assert.equal(result.ok, status === 200);
    if (status !== 200) assert.equal(result.value, undefined);
    return status === 200 ? result.value : result;
  }
  return { request, send };
}

export async function contract(fetch: Fetch) {
  const client = createClient(fetch);
  const { request, send } = client;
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
    [edited, { ...edited, title: 'אחר' }].map((data) => request(shared, 'teacher', 'PUT', data))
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
    { ...quiz, events: [answer(1, 'q', 2, 'a', 'a')] },
    400
  );
  assert.deepEqual(
    (await send(target + '/sessions?after=baseline', 'teacher')).map((h: { id: string }) => h.id),
    ['day-one']
  );

  await batchDelivery(client);
  await questionAttempts(client);
  assert.deepEqual(await send(target + '/sessions?after=day-one', 'summary'), [
    { id: 'delivery', revision: 2 },
    { id: 'questions', revision: 5 },
    { id: 'replay', revision: 1 }
  ]);
  await letterBoards(client);
}

async function batchDelivery({ send, request }: Client) {
  const path = target + '/sessions/delivery';
  const post = (events: Observation[], status = 200) =>
    send(path + '/events', 'device', 'POST', { ...spelling, events }, status);
  const history = Array.from({ length: 104 }, (_, i) => ({
    ...events[i % events.length],
    id: 'word-' + (i + 1),
    sequence: i + 1,
    at: i + 1
  }));
  const first = history.slice(0, 100);
  const [start, edit, error, done] = history.slice(100);

  assert.deepEqual(await post([...first, start], 400), { ok: false, reason: 'invalid' });
  await send(path + '/events', 'teacher', 'GET', undefined, 404);
  assert.deepEqual(await post(first.toReversed()), {
    accepted: 100,
    duplicates: 0,
    nextSequence: 101
  });

  // שגיאה בסוף האצווה אינה שומרת גם את תחילתה התקינה.
  const conflict = { ok: false, reason: 'conflict', nextSequence: 101 };
  assert.deepEqual(await post([start, { ...edit, id: start.id }], 409), conflict);
  assert.deepEqual(await post([start, { ...edit, id: first[0].id }], 409), conflict);
  assert.deepEqual(await post([{ ...first[0], id: 'replacement' }], 409), conflict);
  assert.deepEqual(await post([start, error], 409), {
    ok: false,
    reason: 'gap',
    nextSequence: 101
  });

  // האישור אבד אחרי הכתיבה. הלקוח שולח שוב את אותה אצווה בסדר אחר.
  const mixed = [done, error, edit, edit, start, first[99], first[0]];
  const lost = await request(path + '/events', 'device', 'POST', { ...spelling, events: mixed });
  assert.equal(lost.status, 200);
  await lost.body?.cancel();
  assert.deepEqual(await post(mixed.toReversed()), {
    accepted: 0,
    duplicates: mixed.length,
    nextSequence: 105
  });
  assert.deepEqual(await send(path + '/events', 'teacher'), {
    ...spelling,
    events: history,
    redacted: false
  });
  assert.deepEqual(await send(path + '/events', 'reader'), {
    ...spelling,
    events: history.filter((e) => e.type !== 'word.edit'),
    redacted: true
  });
  assert.deepEqual(await send(path + '/summary', 'summary'), {
    ...spelling,
    count: 104,
    metrics: { started: 26, hints: 0, errors: 26, completed: 26 }
  });
}

const quiz = { schemaVersion: 1, gameId: 'find-letter-game', skillId: 'letter-recognition' };
const answer = (
  sequence: number,
  question: string,
  attempt: number,
  target: string,
  selected: string
) => ({
  id: 'answer-' + sequence,
  sequence,
  at: sequence,
  type: 'question.attempt',
  data: {
    question,
    attempt,
    target,
    selected,
    correct: target === selected,
    elapsedMs: sequence * 100
  }
});

async function questionAttempts({ send, request }: Client) {
  const path = target + '/sessions/questions';
  const post = (events: Observation[], status = 200) =>
    send(path + '/events', 'device', 'POST', { ...quiz, events }, status);
  const a1 = answer(1, 'a', 1, 'x', 'z');
  const b1 = answer(2, 'b', 1, 'y', 'x');
  const a2 = answer(3, 'a', 2, 'x', 'y');
  const b2 = answer(4, 'b', 2, 'y', 'y');
  const a3 = answer(5, 'a', 3, 'x', 'x');
  await post([a1, b1]);
  await isolatedStreams(send);
  assert.deepEqual(await post([a2, b1, a2]), {
    accepted: 1,
    duplicates: 2,
    nextSequence: 4
  });
  // לכל שאלה יעד קבוע ומונה משלה, גם אחרי דחייה של אצווה מעורבת.
  for (const invalid of [
    [answer(4, 'b', 3, 'y', 'y')],
    [answer(4, 'b', 2, 'x', 'x')],
    [b2, answer(5, 'a', 2, 'x', 'x')]
  ]) {
    assert.deepEqual(await post(invalid, 400), { ok: false, reason: 'invalid' });
  }
  assert.deepEqual(await post([a3, b2]), { accepted: 2, duplicates: 0, nextSequence: 6 });

  // שני כותבים ממשיכים מאותה נקודה. אסור למזג בין המסלולים.
  const branches = ['x', 'y'].map((selected) => [
    { ...answer(6, 'c', 1, 'x', selected), id: 'branch-' + selected },
    { ...answer(7, 'd', 1, 'x', selected), id: 'end-' + selected }
  ]);
  const replies = await Promise.all(
    branches.map((events) => request(path + '/events', 'device', 'POST', { ...quiz, events }))
  );
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409]);
  const winner = replies.findIndex((r) => r.ok);
  const loser = 1 - winner;
  assert.deepEqual(await replies[winner].json(), {
    ok: true,
    value: { accepted: 2, duplicates: 0, nextSequence: 8 }
  });
  assert.deepEqual(await replies[loser].json(), { ok: false, reason: 'conflict', nextSequence: 8 });
  // מזהה מהאצווה שנדחתה עדיין פנוי לשימוש.
  const next = { ...answer(8, 'e', 1, 'z', 'z'), id: branches[loser][0].id };
  assert.deepEqual(await post([next]), { accepted: 1, duplicates: 0, nextSequence: 9 });

  // שחזור מלא מהמקור לפי הסדר, במפגש נפרד וללא מסירות חוזרות.
  const history = [a1, b1, a2, b2, a3, ...branches[winner], next];
  const replay = target + '/sessions/replay';
  await send(replay + '/events', 'device', 'POST', { ...quiz, events: history });
  const detail = await send(replay + '/events', 'teacher');
  const summary = await send(replay + '/summary', 'summary');
  assert.deepEqual(detail, { ...quiz, events: history, redacted: false });
  const first = branches[winner][0].data.correct ? 60 : 20;
  assert.deepEqual(summary, { ...quiz, count: 8, metrics: { count: 5, first, median: 0.6 } });
  assert.deepEqual(await send(path + '/events', 'teacher'), detail);
  assert.deepEqual(await send(path + '/summary', 'summary'), summary);
}

// אותו מבחן בארבעת המתאמים. האינדקס צריך להחזיר את הניסיון האחרון גם אחרי לוח אחר.
async function letterBoards({ send }: Client) {
  const path = target + '/sessions/letters';
  const post = (events: Observation[], status = 200) =>
    send(path + '/events', 'device', 'POST', { ...quiz, events }, status);
  const row = (n: number, question: string, attempt: number, selected: string) => {
    const event = answer(n, question, attempt, 'ba', selected);
    return {
      ...event,
      data: {
        ...event.data,
        boardVersion: 1,
        board: '["ga","ba","b__hirik"]',
        grid: '2x3',
        voice: true
      }
    };
  };
  const miss = row(1, 'a', 1, 'ga');
  const other = row(2, 'b', 1, 'ba');
  const correction = row(3, 'a', 2, 'ba');
  assert.equal((await post([miss])).accepted, 1);
  assert.equal((await post([other])).accepted, 1);
  for (const change of [
    { board: '["ba","ga","b__hirik"]' },
    { board: '["ga","ba","ga"]' },
    { target: 'ga', correct: false },
    { correct: false },
    { attempt: 3 },
    { boardVersion: 2 }
  ]) {
    await post([{ ...correction, data: { ...correction.data, ...change } }], 400);
  }
  assert.deepEqual(await post([correction, miss]), { accepted: 1, duplicates: 1, nextSequence: 4 });
  const history = [miss, other, correction];
  assert.deepEqual(await post(history), { accepted: 0, duplicates: 3, nextSequence: 4 });
  await post([row(4, 'a', 3, 'ba')], 400);
  await send(path + '/events', 'summary', 'GET', undefined, 403);
  assert.deepEqual((await send(path + '/events', 'reader')).events, history);
  assert.deepEqual(await send(path + '/summary', 'summary'), {
    ...quiz,
    count: 3,
    metrics: { count: 2, first: 50, median: 0.15 }
  });
}

async function isolatedStreams(send: Client['send']) {
  const scopes = [
    { who: 'peer', path: base + '/learners/peer', letter: 'p' },
    {
      who: 'neighbor',
      path: '/v1/workspaces/' + otherWorkspace + '/learners/' + learner,
      letter: 'n'
    }
  ] as const;
  // אותו מזהה מפגש, שאלה ואירוע בשלושה תחומים, עם יעד שונה בכל אחד.
  for (const { who, path, letter } of scopes) {
    const url = path + '/sessions/questions/events';
    const batch = { ...quiz, events: [answer(1, 'a', 1, letter, letter)] };
    await send(url, 'device', 'POST', batch, 403);
    assert.deepEqual(await send(url, who, 'POST', batch), {
      accepted: 1,
      duplicates: 0,
      nextSequence: 2
    });
  }
  for (const { who, path, letter } of scopes) {
    const url = path + '/sessions/questions';
    await send(url + '/events', 'teacher', 'GET', undefined, 403);
    assert.deepEqual((await send(url + '/events', who)).events, [
      answer(1, 'a', 1, letter, letter)
    ]);
  }
}

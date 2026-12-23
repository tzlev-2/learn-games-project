import { afterAll, beforeAll, expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { createProduct } from '../src/product';
import { limits } from '../src/identity/limits';
import { localMediaStore } from '../src/media/local';
import { start } from './identity/fixture';
import { png } from './media/fixtures';

let dir: string;
let db: Database;
let app: ReturnType<typeof createProduct>;
let clock = start;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'lg-isolation-'));
  db = new Database(':memory:');
  app = createProduct({
    ...sqlite(db),
    identity: sqliteIdentity(db),
    media: localMediaStore(dir),
    deviceLifetimeMs: null,
    now: () => clock,
    async identify(req) {
      const subject = /^user=([a-z0-9-]+)$/.exec(req.headers.get('cookie') ?? '')?.[1];
      return subject ? { subject, email: subject + '@example.test' } : null;
    }
  });
});
afterAll(async () => {
  db.close();
  await rm(dir, { recursive: true });
});

type Auth = Record<string, string>;
const as = (user: string): Auth => ({ cookie: 'user=' + user });
async function send(method: string, path: string, auth: Auth, body?: unknown) {
  const binary = body instanceof Uint8Array;
  return app.fetch(
    new Request('http://localhost' + path, {
      method,
      headers: {
        ...auth,
        ...(body !== undefined && { 'content-type': binary ? 'image/png' : 'application/json' })
      },
      body:
        body === undefined ? undefined : binary ? new Blob([body.slice()]) : JSON.stringify(body)
    })
  );
}
async function value(reply: Response) {
  const data = await reply.json();
  if (reply.status !== 200) throw new Error(reply.status + ' ' + JSON.stringify(data));
  return data.value;
}

/** סביבה מלאה: תלמיד, קובץ, אוסף, הקצאה, הזמנה ומכשיר מצומד. */
async function classroom(name: string) {
  const auth = as(name);
  const w = '/v1/workspaces/';
  const workspace = (
    await value(await send('POST', '/v1/workspaces', auth, { name, kind: 'personal' }))
  ).id;
  const learner = (
    await value(await send('POST', w + workspace + '/learners', auth, { nickname: name }))
  ).id;
  const media = await value(await send('POST', w + workspace + '/media', auth, png));
  const item = {
    type: 'word',
    id: 'one',
    text: 'secret-' + name,
    image: { provider: 'private', key: media.key, version: media.version }
  };
  const draft = { schemaVersion: 1, expectedRevision: 0, title: 'lesson-' + name, items: [item] };
  await value(await send('PUT', w + workspace + '/content/lesson', auth, draft));
  const student = w + workspace + '/learners/' + learner;
  await value(
    await send('POST', student + '/content/lesson/assign', auth, {
      schemaVersion: 1,
      expectedRevision: 0,
      source: { id: 'lesson', revision: 1 }
    })
  );
  const invitation = (
    await value(
      await send('POST', student + '/invitations', auth, {
        email: 'someone@example.test',
        role: 'summary',
        expiresAt: clock + 86_400_000
      })
    )
  ).id;
  await value(await send('PUT', student + '/visibility', auth, { ids: ['old'], hidden: true }));
  const challenge = await value(await send('POST', '/v1/pairings', {}, {}));
  await value(await send('POST', student + '/devices', auth, { code: challenge.code }));
  const grant = await value(
    await send('POST', '/v1/pairings/claim', {}, { claimToken: challenge.claimToken })
  );
  return { auth, workspace, learner, media, draft, invitation, grant, student };
}

test('no registered route lets another teacher, tablet or visitor reach a classroom', async () => {
  const mine = await classroom('first');
  const other = await classroom('second');
  const snapshot = () =>
    JSON.stringify(
      ['lg_identity_v1', 'lg_content_v1', 'lg_tracking_v1'].map((table) =>
        db
          .query<Record<string, unknown>, []>('SELECT * FROM ' + table)
          .all()
          // רישום סירובים ומוני שימוש משתנים בכוונה.
          .filter((row) => row.entity !== 'audit' && row.entity !== 'attempts')
      )
    );
  const before = snapshot();
  const routes = [
    ...new Map(
      app.routes
        .filter((r) => r.method !== 'ALL' && r.path.includes(':workspace'))
        .map((r) => [r.method + ' ' + r.path, r])
    ).values()
  ];
  // רשימת הנתיבים מגיעה מהשרת. נתיב חדש נכנס לבדיקה בלי לעדכן אותה.
  expect(routes.length).toBeGreaterThanOrEqual(20);
  const bodies: unknown[] = [
    {},
    mine.draft,
    { schemaVersion: 1, expectedRevision: 0, source: { id: 'lesson', revision: 1 } },
    { nickname: 'intruder' },
    { code: '00000000' },
    { ids: ['lesson'], hidden: true },
    { workspaceId: mine.workspace, learnerId: mine.learner, confirm: 'erase' },
    { workspaceId: mine.workspace, learnerId: mine.learner, retentionDays: 1 },
    { email: 'second@example.test', role: 'typing', expiresAt: start + 86_400_000 }
  ];
  const intruders: [string, Auth][] = [
    ['teacher', other.auth],
    ['tablet', { authorization: 'Bearer ' + other.grant.token }],
    ['visitor', {}]
  ];
  let calls = 0;
  for (const { method, path } of routes) {
    const isDevice = path.includes('/devices');
    const isMedia = path.includes('/media');
    const fill = (workspace: string, learner: string) =>
      path
        .replace(':workspace', workspace)
        .replace(':learner', learner)
        .replace(':key', mine.media.key)
        .replace(':version', mine.media.version)
        .replace(
          ':id',
          isDevice
            ? mine.grant.deviceId
            : path.includes('/invitations')
              ? mine.invitation
              : 'lesson'
        );
    const targets = [fill(mine.workspace, mine.learner)];
    // גם סביבה של הפורץ עם תלמיד של מורה אחר.
    if (path.includes(':learner')) targets.push(fill(other.workspace, mine.learner));
    else if (isMedia && path.includes(':key')) targets.push(fill(other.workspace, ''));
    for (const [who, auth] of intruders)
      for (const target of targets)
        for (const body of method === 'GET' || method === 'DELETE'
          ? [undefined]
          : [...bodies, png]) {
          const query = path.endsWith(':version') ? '?contentId=lesson&revision=1' : '';
          const reply = await send(method, target + query, auth, body);
          const text = await reply.text();
          expect([400, 401, 403, 404, 429], [who, method, path, text].join(' ')).toContain(
            reply.status
          );
          expect(text).not.toMatch(/secret-first|lesson-first|someone@example/);
          calls++;
        }
  }
  expect(calls).toBeGreaterThan(300);
  expect(snapshot()).toBe(before);
  // הבעלים והמכשיר המקוריים ממשיכים לעבוד, כך שהסירוב אינו תקלה כללית.
  expect((await send('GET', mine.student + '/content/lesson', mine.auth)).status).toBe(200);
  const tablet = { authorization: 'Bearer ' + mine.grant.token };
  expect((await send('GET', mine.student + '/content/lesson', tablet)).status).toBe(200);
  expect(
    (await value(await send('GET', '/v1/me', other.auth))).workspaces.map(
      (w: { id: string }) => w.id
    )
  ).toEqual([other.workspace]);
});

test('daily limits stop bulk creation for one teacher only and reset later', async () => {
  const create = (user: string) =>
    send('POST', '/v1/workspaces', as(user), { name: 'n', kind: 'personal' });
  const results = await Promise.all(
    Array.from({ length: limits.workspacesPerDay + 5 }, () => create('bulk'))
  );
  const created = results.filter((r) => r.status === 200).length;
  expect(created).toBeLessThanOrEqual(limits.workspacesPerDay);
  for (let i = created; i < limits.workspacesPerDay; i++) await create('bulk');
  expect((await create('bulk')).status).toBe(429);
  expect((await create('calm')).status).toBe(200);
  clock += 86_400_001;
  expect((await create('bulk')).status).toBe(200);
  // הגבול הכולל נשאר גם אחרי שהמונה היומי התאפס.
  for (let day = 0; day < 3; day++) {
    for (let i = 0; i < limits.workspacesPerDay; i++) await create('bulk');
    clock += 86_400_001;
  }
  const { workspaces } = await value(await send('GET', '/v1/me', as('bulk')));
  expect(workspaces).toHaveLength(limits.workspaces);
  expect((await create('bulk')).status).toBe(429);
});

test('uploads and publications are counted per teacher and refused with 429', async () => {
  const own = await classroom('uploader');
  const row = db.query<{ id: string; payload: string }, []>(
    "SELECT id,payload FROM lg_identity_v1 WHERE entity='attempts' AND (id LIKE 'uploads:%' OR id LIKE 'publications:%')"
  );
  for (const { id, payload } of row.all()) {
    const max = id.startsWith('uploads') ? limits.uploadsPerDay : limits.publicationsPerDay;
    db.run('UPDATE lg_identity_v1 SET payload=? WHERE id=?', [
      JSON.stringify({ ...JSON.parse(payload), count: max }),
      id
    ]);
  }
  const base = '/v1/workspaces/' + own.workspace;
  expect((await send('POST', base + '/media', own.auth, png)).status).toBe(429);
  expect((await send('PUT', base + '/content/more', own.auth, own.draft)).status).toBe(429);
  expect((await send('GET', base + '/content', own.auth)).status).toBe(200);
});

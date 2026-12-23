import assert from 'node:assert/strict';
import { client, type Fetch } from '../identity/contract.ts';
import { png } from '../media/fixtures.ts';
import type { Resource } from 'learning-platform';

export const lesson = { id: 'lesson', revision: 1 };
export const edition = {
  schemaVersion: 1,
  expectedRevision: 0,
  title: 'Practice',
  items: [{ type: 'word', id: 'a', text: 'one' }]
};
export const batch = {
  schemaVersion: 1,
  gameId: 'wordys-game',
  skillId: 'spelling',
  content: lesson,
  events: [
    { id: 'e1', type: 'word.started', at: 5, sequence: 1, data: { word: 'one', beginner: false } },
    {
      id: 'e2',
      type: 'word.edit',
      at: 6,
      sequence: 2,
      data: {
        word: 'one',
        source: 'virtual',
        position: 1,
        added: 'o',
        removed: '',
        errorAt: 0,
        blocked: false
      }
    }
  ]
};

export async function provision(fetch: Fetch) {
  const api = client(fetch);
  const { setup, call, owner, pairing, bearer, claimPath } = api;
  const group = await setup();
  const { first, workspace, a } = group;
  const pair = await pairing();
  const approved = await call(first + '/devices', owner, 'POST', { code: pair.code });
  const { token } = await call<{ token: string }>(claimPath, null, 'POST', {
    claimToken: pair.claimToken
  });
  const headers = bearer(token);
  const scope = { workspaceId: String(workspace.id), learnerId: String(a.id) };
  const path = first + '/privacy';
  const remove = { ...scope, confirm: 'erase' };
  return { ...api, ...group, pair, approved, headers, token, scope, path, remove };
}

/** אותו תרחיש לכל ספק. רק ערכים סינתטיים. */
export async function privacyContract(fetch: Fetch) {
  const {
    first,
    second,
    w,
    call,
    send,
    path,
    owner,
    guest,
    headers,
    scope,
    remove,
    cookie,
    invite,
    acceptPath,
    pair,
    approved,
    token,
    b,
    students,
    setup
  } = await provision(fetch);
  const foreign = await setup();
  const share = await invite(first, 'typing', 8_000_000_000_000);
  await call(acceptPath, guest, 'POST', { token: share.token });
  const unused = await invite(first, 'summary', 8_000_000_000_000);
  async function upload() {
    const response = await fetch(
      new Request('http://localhost' + w + '/media', {
        method: 'POST',
        headers: { ...cookie(owner), 'content-type': 'image/png' },
        body: png
      })
    );
    assert.equal(response.status, 200);
    const { value } = (await response.json()) as { value: Resource };
    return value;
  }
  const shared = await upload();
  const unique = await upload();
  const sibling = await upload();
  const data = (image: Resource, expectedRevision: number) => ({
    ...edition,
    expectedRevision,
    items: [{ ...edition.items[0], image }]
  });
  const reference = (image: Resource) => '/media/' + image.key + '/' + image.version;
  const media = (image: Resource) =>
    fetch(new Request('http://localhost' + w + reference(image), { headers: cookie(owner) }));
  await call(w + '/content/lesson', owner, 'PUT', data(shared, 0));
  await call(w + '/content/lesson', owner, 'PUT', { ...edition, expectedRevision: 1 });
  await call(first + '/content/lesson/assign', owner, 'POST', {
    schemaVersion: 1,
    expectedRevision: 0,
    source: lesson
  });
  await call(first + '/content/lesson', owner, 'PUT', data(unique, 1));
  await call(first + '/content/lesson', owner, 'PUT', data(sibling, 2));
  await call(second + '/content/lesson', owner, 'PUT', data(sibling, 0));
  await call(second + '/content/lesson', owner, 'PUT', {
    ...edition,
    title: 'Other personal material',
    expectedRevision: 1
  });
  await call(foreign.first + '/content/lesson', owner, 'PUT', {
    ...edition,
    title: 'Foreign practice'
  });
  const eventPath = first + '/sessions/morning/events';
  await call(eventPath, headers, 'POST', batch);
  await call(eventPath, guest);

  for (const [who, status] of [
    [guest, 403],
    [headers, 401],
    [null, 401]
  ] as const) {
    await call(path, who, 'GET', undefined, status);
    await call(w + '/pending-erasures', who, 'GET', undefined, status);
    await call(path + '/export', who, 'GET', undefined, status);
    await call(path + '/retention', who, 'PUT', { ...scope, retentionDays: 2 }, status);
    await call(
      path + '/cleanup',
      who,
      'POST',
      { ...scope, confirm: 'cleanup', before: 1, retentionDays: 1 },
      status
    );
    await call(path + '/erase', who, 'POST', remove, status);
  }
  const crossed = { ...remove, workspaceId: foreign.workspace.id };
  const wrong = foreign.students + '/' + scope.learnerId + '/privacy';
  await call(wrong + '/erase', owner, 'POST', crossed, 404);
  await call(wrong + '/export', owner, 'GET', undefined, 404);
  for (const input of [
    {},
    scope,
    crossed,
    { ...remove, learnerId: b.id },
    { ...remove, extra: true }
  ])
    await call(path + '/erase', owner, 'POST', input, 400);
  const summary = await call(path, owner);
  assert.deepEqual(summary, {
    ...scope,
    nickname: 'One',
    sessions: 1,
    events: 2,
    assignments: 1,
    versions: 3,
    devices: 1,
    invitations: 2,
    retentionDays: null,
    eligible: 0,
    before: null
  });
  await call(path + '/retention', owner, 'PUT', { ...scope, retentionDays: 2 });
  assert.equal('hidden' in (await call(path + '/export', owner)), false);
  await call(first + '/visibility', owner, 'PUT', { ids: ['lesson'], hidden: true });
  const exported = await call(path + '/export', owner);
  assert.equal(exported.schemaVersion, 1);
  assert.equal(exported.retentionDays, 2);
  assert.equal(exported.nickname, 'One');
  assert.deepEqual(exported.hidden, ['lesson']);
  assert.ok(Array.isArray(exported.sessions) && exported.sessions.length === 1);
  assert.deepEqual(exported.sessions[0].events, batch.events);
  assert.deepEqual(exported.sessions[0].content, lesson);
  assert.ok(Array.isArray(exported.assignments) && exported.assignments.length === 3);
  assert.equal(exported.assignments[0].value.items[0].text, 'one');
  const serialized = JSON.stringify(exported);
  for (const hidden of [
    token,
    share.token,
    share.id,
    pair.claimToken,
    approved.id,
    owner,
    guest,
    scope.workspaceId,
    scope.learnerId,
    b.id,
    shared.key,
    unique.key,
    sibling.key,
    'Other personal material',
    'Foreign practice'
  ])
    assert.ok(!serialized.includes(String(hidden)));
  assert.doesNotMatch(
    serialized,
    /token|subject|workspaceId|learnerId|deviceId|claimHash|example\.test/
  );

  await call(path + '/erase', owner, 'POST', remove);
  await call(path + '/erase', owner, 'POST', remove);
  assert.deepEqual(await call(w + '/pending-erasures', owner), []);
  const survivors = await call<{ id: string }[]>(students, owner);
  assert.deepEqual(
    survivors.map((s) => s.id),
    [b.id]
  );
  assert.deepEqual((await call('/v1/me', guest)).workspaces, []);
  await call(acceptPath, guest, 'POST', { token: unused.token }, 403);
  await call(path + '/export', owner, 'GET', undefined, 404);
  await call(eventPath, guest, 'GET', undefined, 403);
  await call(first + '/content/lesson', owner, 'PUT', edition, 403);
  for (const route of [
    '/v1/device',
    first + '/content',
    first + reference(unique) + '?contentId=lesson&revision=2',
    eventPath
  ]) {
    const result =
      route === eventPath ? await send(route, headers, 'POST', batch) : await send(route, headers);
    assert.equal(result.status, 401);
    assert.equal(result.reason, 'unauthorized');
  }
  assert.equal((await media(unique)).status, 404);
  for (const ref of [shared, sibling]) assert.equal((await media(ref)).status, 200);
  assert.equal((await call(second + '/content/lesson', owner)).revision, 2);
  assert.equal((await call(foreign.first + '/content/lesson', owner)).title, 'Foreign practice');
  assert.equal((await call(w + '/content/lesson?revision=1', owner)).revision, 1);
  return { scope, unique };
}

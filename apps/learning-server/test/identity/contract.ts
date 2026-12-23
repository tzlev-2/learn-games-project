import assert from 'node:assert/strict';

export type Fetch = (request: Request) => Promise<Response>;
type Fields = Record<string, unknown>;

// הזהויות סינתטיות, והקידומת מבודדת גם ריצות חוזרות באותו מסד ניסוי.
export function client(fetch: Fetch) {
  const prefix = crypto.randomUUID();
  const owner = 'owner-' + prefix;
  const guest = 'guest-' + prefix;
  const other = 'other-' + prefix;
  const cookie = (user: string) => ({ cookie: 'user=' + user });
  const bearer = (token: string) => ({ authorization: 'Bearer ' + token });
  type Credentials = string | Record<string, string> | null;

  async function send(path: string, who: Credentials, method = 'GET', body?: unknown) {
    const response = await fetch(
      new Request('http://localhost' + path, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(typeof who === 'string' ? cookie(who) : who)
        },
        body: body === undefined ? undefined : JSON.stringify(body)
      })
    );
    assert.match(response.headers.get('Cache-Control') ?? '', /no-store/);
    const result = (await response.json()) as { ok: boolean; value?: unknown; reason?: string };
    assert.equal(result.ok, response.status === 200, path);
    if (!result.ok) assert.equal(result.value, undefined);
    return { status: response.status, value: result.value, reason: result.reason };
  }
  async function call<T = Fields>(
    path: string,
    who: Credentials,
    method = 'GET',
    body?: unknown,
    expected = 200
  ) {
    const result = await send(path, who, method, body);
    assert.equal(result.status, expected, method + ' ' + path + ' ' + result.reason);
    return result.value as T;
  }
  async function setup() {
    const workspace = await call('/v1/workspaces', owner, 'POST', {
      name: 'Team',
      kind: 'organization'
    });
    const w = '/v1/workspaces/' + workspace.id;
    const students = w + '/learners';
    const a = await call(students, owner, 'POST', { nickname: 'One' });
    const b = await call(students, owner, 'POST', { nickname: 'Two' });
    return {
      workspace,
      w,
      students,
      a,
      b,
      first: students + '/' + a.id,
      second: students + '/' + b.id
    };
  }
  const invite = (path: string, role: string, expiresAt: number) =>
    call<{ id: string; token: string }>(path + '/invitations', owner, 'POST', {
      email: guest + '@example.test',
      role,
      expiresAt
    });
  const pairing = () =>
    call<{ claimToken: string; code: string; expiresAt: number }>('/v1/pairings', null, 'POST', {});
  const claimPath = '/v1/pairings/claim';
  const acceptPath = '/v1/invitations/accept';
  return {
    owner,
    guest,
    other,
    cookie,
    bearer,
    call,
    send,
    setup,
    pairing,
    invite,
    claimPath,
    acceptPath
  };
}

function oneSuccess(results: Awaited<ReturnType<ReturnType<typeof client>['send']>>[]) {
  const success = results.filter((r) => r.status === 200);
  assert.equal(success.length, 1);
  assert.ok(results.every((r) => [200, 400, 403, 409].includes(r.status)));
  return success[0].value as Fields;
}

export async function identityContract(fetch: Fetch, at: number) {
  const {
    owner,
    guest,
    other,
    cookie,
    bearer,
    call,
    send,
    setup,
    pairing,
    invite,
    claimPath,
    acceptPath
  } = client(fetch);
  const { workspace, w, students, a, first, second } = await setup();
  const personal = await call('/v1/workspaces', guest, 'POST', {
    name: 'Personal',
    kind: 'personal'
  });
  assert.equal(personal.owner, true);
  assert.deepEqual((await call('/v1/me', guest)).workspaces, [personal]);
  await call('/v1/me', null, 'GET', undefined, 401);
  await call(students, other, 'GET', undefined, 403);
  await call(students, other, 'POST', { nickname: 'Three' }, 403);
  await call(students, owner, 'POST', { nickname: 'Three', subject: other }, 400);
  await call(first + '/invitations', other, 'GET', undefined, 403);
  await call(
    first + '/invitations',
    owner,
    'POST',
    { email: 'invalid', role: 'summary', expiresAt: at + 1000 },
    400
  );
  await call(first + '/devices', other, 'GET', undefined, 403);
  await call(first + '/content', other, 'GET', undefined, 403);
  await call(first + '/sessions', other, 'GET', undefined, 403);
  await call(w + '/content', other, 'GET', undefined, 403);
  await call(w + '/learners/missing/content', owner, 'GET', undefined, 403);
  await call(
    first.replace(String(workspace.id), String(personal.id)) + '/sessions',
    guest,
    'GET',
    undefined,
    403
  );
  const expiresAt = at + 900_000;
  const summary = await invite(first, 'summary', expiresAt);
  await call(acceptPath, other, 'POST', { token: summary.token }, 403);
  assert.deepEqual((await call('/v1/me', guest)).workspaces, [personal]);
  oneSuccess(
    await Promise.all([1, 2].map(() => send(acceptPath, guest, 'POST', { token: summary.token })))
  );
  await call(acceptPath, guest, 'POST', { token: summary.token }, 403);
  assert.deepEqual((await call('/v1/me', guest)).workspaces, [
    personal,
    { ...workspace, owner: false }
  ]);
  assert.deepEqual(await call(students, guest), [
    { id: a.id, nickname: 'One', group: null, permissions: ['learning.summary.read'] }
  ]);
  assert.deepEqual(await call(first + '/invitations', owner), [
    { id: summary.id, email: guest + '@example.test', role: 'summary', expiresAt, accepted: true }
  ]);
  await call(first + '/devices', guest, 'POST', { code: '00000000' }, 403);
  await call(first + '/invitations/' + summary.id, guest, 'DELETE', undefined, 403);
  await call(second + '/invitations/' + summary.id, owner, 'DELETE', undefined, 404);
  await call(second + '/sessions', guest, 'GET', undefined, 403);
  const typing = await invite(second, 'typing', expiresAt);
  await call(acceptPath, guest, 'POST', { token: typing.token });
  const rows = await call<Fields[]>(students, guest);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.find((r) => r.id === a.id)?.permissions, ['learning.summary.read']);
  assert.deepEqual(rows.find((r) => r.id !== a.id)?.permissions, [
    'learning.summary.read',
    'learning.events.read',
    'learning.typing.read'
  ]);
  await call(first + '/content', guest, 'GET', undefined, 403);
  await call(w + '/content', guest, 'GET', undefined, 403);

  const request = await pairing();
  assert.match(request.code, /^\d{8}$/);
  const claim = { claimToken: request.claimToken };
  assert.deepEqual(await send(claimPath, null, 'POST', claim), {
    status: 409,
    reason: 'pending',
    value: undefined
  });
  const approved = oneSuccess(
    await Promise.all(
      [1, 2].map(() => send(first + '/devices', owner, 'POST', { code: request.code }))
    )
  );
  const device = oneSuccess(
    await Promise.all([1, 2].map(() => send(claimPath, null, 'POST', claim)))
  );
  assert.equal(approved.id, device.deviceId);
  assert.equal(approved.expiresAt, device.expiresAt);
  assert.equal(device.workspaceId, workspace.id);
  assert.equal(device.learnerId, a.id);
  assert.equal(device.nickname, 'One');
  assert.notEqual(device.token, request.claimToken);
  const auth = bearer(String(device.token));
  const { token, ...info } = device;
  assert.deepEqual(await call('/v1/device', auth), info);
  assert.deepEqual(await call(first + '/devices', owner), [approved]);
  await call('/v1/device', bearer(request.claimToken), 'GET', undefined, 401);
  await call('/v1/device', { ...auth, ...cookie(owner) }, 'GET', undefined, 401);
  await call(claimPath, null, 'POST', claim, 400);
  await call(first + '/devices', owner, 'POST', { code: request.code }, 400);
  await call(first + '/content', { ...auth, ...cookie(owner) }, 'GET', undefined, 401);
  await call('/v1/me', auth, 'GET', undefined, 401);
  await call(w + '/content', auth, 'GET', undefined, 403);
  await call(second + '/content', auth, 'GET', undefined, 403);
  await call(first + '/sessions', auth, 'GET', undefined, 403);
  const content = first + '/content/one';
  const sheet = {
    schemaVersion: 1,
    title: 'Box',
    expectedRevision: 0,
    items: [{ type: 'word', id: 'one', text: 'abc' }]
  };
  await call(content, auth, 'PUT', sheet, 403);
  await call(content, owner, 'PUT', sheet);
  await call(content, auth);
  const events = first + '/sessions/s1/events';
  const data = { word: 'abc', beginner: false };
  const batch = {
    schemaVersion: 1,
    gameId: 'wordys-game',
    skillId: 'spelling',
    content: { id: 'one', revision: 1 },
    events: [
      { id: 'e1', type: 'word.started', sequence: 1, at, data },
      {
        id: 'e2',
        type: 'word.edit',
        sequence: 2,
        at,
        data: {
          word: 'abc',
          position: 1,
          added: 'x',
          removed: '',
          errorAt: 1,
          blocked: false,
          source: 'virtual'
        }
      }
    ]
  };
  await call(events, owner, 'POST', batch, 403);
  await call(events, guest, 'POST', batch, 403);
  await call(events.replace(first, second), auth, 'POST', batch, 403);
  await call(events, auth, 'POST', batch);
  await call(events, auth, 'GET', undefined, 403);
  await call(events, guest, 'GET', undefined, 403);
  await call(events, other, 'GET', undefined, 403);
  const report = await call(first + '/sessions/s1/summary', guest);
  assert.doesNotMatch(JSON.stringify(report), /word\.edit|"added"/);
  assert.equal((await call(events, owner)).redacted, false);
  const read = await invite(first, 'events', expiresAt);
  await call(acceptPath, guest, 'POST', { token: read.token });
  const redacted = await call(events, guest);
  assert.equal(redacted.redacted, true);
  assert.doesNotMatch(JSON.stringify(redacted), /word\.edit|"added"/);
  assert.equal(await call(first + '/invitations/' + read.id, owner, 'DELETE'), true);
  await call(events, guest, 'GET', undefined, 403);
  assert.equal(await call(first + '/invitations/' + summary.id, owner, 'DELETE'), true);
  await call(first + '/sessions', guest, 'GET', undefined, 403);
  await call(second + '/sessions', guest);
  await call(second + '/invitations/' + typing.id, owner, 'DELETE');
  assert.deepEqual((await call('/v1/me', guest)).workspaces, [personal]);
  await call(second + '/devices/' + approved.id, owner, 'DELETE', undefined, 404);
  assert.equal(await call(first + '/devices/' + approved.id, owner, 'DELETE'), true);
  await call('/v1/device', auth, 'GET', undefined, 401);
  await call(events, auth, 'POST', batch, 401);
  await call(content, auth, 'GET', undefined, 401);
  return { summary, device, request };
}

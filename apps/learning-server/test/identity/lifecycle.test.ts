import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { createIdentityApi } from '../../src/identity';
import { client } from './contract';
import { fixture, start, deviceLifetimeMs } from './fixture';

test('restart preserves scope, grants, device credentials and revocation', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'lg-identity-'));
  const file = join(dir, 'identity.sqlite');
  let db = new Database(file);
  let now = start;
  let api = fixture(sqliteIdentity(db), () => now, null);
  const { setup, call, guest, owner, invite, acceptPath, pairing, claimPath, bearer } = client(
    async (req) => api.app.fetch(req)
  );
  function restart() {
    db.close();
    db = new Database(file);
    api = fixture(sqliteIdentity(db), () => now, null);
  }
  try {
    const { first, second, students } = await setup();
    const permissions = await invite(first, 'summary', now + 100);
    const pending = await invite(second, 'typing', now + 100);
    const { code, claimToken, expiresAt } = await pairing();
    restart();
    await call(acceptPath, guest, 'POST', { token: permissions.token });
    const approved = await call(first + '/devices', owner, 'POST', { code });
    expect(await call<unknown[]>(first + '/devices', owner)).toEqual([
      { ...approved, claimExpiresAt: expiresAt }
    ]);
    restart();
    const { token } = await call<{ token: string }>(claimPath, null, 'POST', { claimToken });
    restart();
    await call('/v1/device', bearer(token));
    await call(first + '/sessions', guest);
    now += 100;
    await call(acceptPath, guest, 'POST', { token: pending.token }, 403);
    await call(first + '/sessions', guest, 'GET', undefined, 403);
    expect(await call<unknown[]>(first + '/invitations', owner)).toEqual([]);
    expect((await call('/v1/me', guest)).workspaces).toEqual([]);
    await call(students, guest, 'GET', undefined, 403);
    expect(approved.expiresAt).toBeNull();
    now += 365 * 86_400_000;
    restart();
    expect((await call('/v1/device', bearer(token))).expiresAt).toBeNull();
    expect(await call<unknown[]>(first + '/devices', owner)).toEqual([approved]);
    await call(first + '/devices/' + approved.id, owner, 'DELETE');
    restart();
    await call('/v1/device', bearer(token), 'GET', undefined, 401);
    await call(first + '/content', bearer(token), 'GET', undefined, 401);
    expect(await call<unknown[]>(first + '/devices', owner)).toEqual([]);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});

test('one-time approval expires both before and after confirmation, device expiry is independent', async () => {
  const db = new Database(':memory:');
  let now = start;
  try {
    const { app } = fixture(sqliteIdentity(db), () => now);
    const { call, setup, owner, guest, invite, acceptPath, pairing, claimPath, bearer } = client(
      async (req) => app.fetch(req)
    );
    const { first } = await setup();
    const path = first + '/devices';
    const invitation = await invite(first, 'events', start + 500);
    await call(first + '/invitations/' + invitation.id, owner, 'DELETE');
    await call(acceptPath, guest, 'POST', { token: invitation.token }, 403);
    const expired = await pairing();
    now = expired.expiresAt;
    await call(path, owner, 'POST', { code: expired.code }, 400);
    await call(claimPath, null, 'POST', { claimToken: expired.claimToken }, 400);
    const waiting = await pairing();
    await call(path, owner, 'POST', { code: waiting.code });
    now = waiting.expiresAt;
    await call(claimPath, null, 'POST', { claimToken: waiting.claimToken }, 400);
    expect(await call<unknown[]>(path, owner)).toEqual([]);
    const revoked = await pairing();
    const confirmed = await call(path, owner, 'POST', { code: revoked.code });
    await call(path + '/' + confirmed.id, owner, 'DELETE');
    await call(claimPath, null, 'POST', { claimToken: revoked.claimToken }, 400);
    const valid = await pairing();
    const approval = await call(path, owner, 'POST', { code: valid.code });
    const { token } = await call<{ token: string }>(claimPath, null, 'POST', {
      claimToken: valid.claimToken
    });
    expect(approval.expiresAt).toBe(now + deviceLifetimeMs);
    now += deviceLifetimeMs - 1;
    await call('/v1/device', bearer(token));
    now++;
    await call('/v1/device', bearer(token), 'GET', undefined, 401);
    await call(first + '/content', bearer(token), 'GET', undefined, 401);
    expect(await call<unknown[]>(path, owner)).toEqual([]);
  } finally {
    db.close();
  }
});

test('approval attempts are atomic across learners and API instances and recover after the window', async () => {
  const db = new Database(':memory:');
  let now = start;
  try {
    const one = fixture(sqliteIdentity(db), () => now);
    const two = fixture(sqliteIdentity(db), () => now);
    let next = 0;
    const { setup, owner, send, call, pairing } = client(async (req) =>
      (++next % 2 ? one : two).app.fetch(req)
    );
    const { first, second } = await setup();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        send((i % 2 ? first : second) + '/devices', owner, 'POST', { code: '00000000' })
      )
    );
    expect(results.filter((result) => result.status === 400)).toHaveLength(5);
    expect(results.filter((result) => result.status === 429)).toHaveLength(5);
    const pending = await pairing();
    const reopened = fixture(sqliteIdentity(db), () => now);
    await client(async (req) => reopened.app.fetch(req)).call(
      first + '/devices',
      owner,
      'POST',
      { code: pending.code },
      429
    );
    now = pending.expiresAt;
    await call(first + '/devices', owner, 'POST', { code: (await pairing()).code });
  } finally {
    db.close();
  }
});

test('media authentication, exact path decoding, subject binding, request limits and fail closed storage', async () => {
  const db = new Database(':memory:');
  try {
    const store = sqliteIdentity(db);
    const now = () => start;
    const { app, authenticate } = fixture(store, now);
    const { setup, owner, guest, call, invite, cookie, acceptPath, bearer, pairing, claimPath } =
      client(async (req) => app.fetch(req));
    const { a, first, second, w } = await setup();
    const actor = (path: string, headers: HeadersInit) =>
      authenticate(new Request('http://localhost' + path, { headers }));
    const media = '/media/item/v1?contentId=test&revision=1';
    const invitation = await invite(first, 'typing', start + 1000);
    await call(acceptPath, guest, 'POST', { token: invitation.token });
    const request = await pairing();
    await call(first + '/devices', owner, 'POST', { code: request.code });
    const { token } = await call<{ token: string }>(claimPath, null, 'POST', {
      claimToken: request.claimToken
    });
    const encoded = first
      .replace('/learners/', '/%6cearners/')
      .replace(String(a.id), encodeURIComponent(String(a.id)).replace('-', '%2D'));
    expect(await actor(encoded + media, bearer(token))).toMatchObject({
      learners: [a.id],
      permissions: ['content.read', 'learning.record']
    });
    expect((await actor(w + media, bearer(token)))?.permissions).toEqual([]);
    expect((await actor(second + media, bearer(token)))?.permissions).toEqual([]);
    expect((await actor(first + media, cookie(guest)))?.permissions).not.toContain('content.read');
    expect((await actor(first + media, cookie(owner)))?.permissions).toContain('content.read');
    expect((await actor(w + media, cookie(owner)))?.permissions).toContain('library.read');
    for (const tail of ['%2fother', '%252fother', '%zz', '%'])
      expect(await actor(first + tail + media, cookie(owner))).toBeNull();
    expect(await actor(first + media, { ...cookie(owner), authorization: 'bad' })).toBeNull();
    const options = {
      store,
      now,
      deviceLifetimeMs,
      identify: async () => ({ subject: 'replacement', email: guest + '@example.test' })
    };
    const replacement = createIdentityApi(options);
    expect(
      (await replacement.authenticate(new Request('http://localhost' + first + media)))?.permissions
    ).toEqual([]);
    expect(() => createIdentityApi({ ...options, deviceLifetimeMs: 0 })).toThrow();
    await call('/v1/pairings', owner, 'POST', {}, 401);
    await call('/v1/pairings', null, 'POST', { nickname: 'One' }, 400);
    await call('/v1/workspaces', owner, 'POST', { name: 'x'.repeat(5000), kind: 'personal' }, 413);
    db.run('DROP TABLE lg_identity_v1');
    await call('/v1/me', owner, 'GET', undefined, 503);
    await call(first + '/sessions', owner, 'GET', undefined, 503);
    await call('/v1/device', bearer(token), 'GET', undefined, 503);
  } finally {
    db.close();
  }
});

test('a guest list and per-request lookup never read an unrelated learner document', async () => {
  const db = new Database(':memory:');
  try {
    const { app } = fixture(sqliteIdentity(db), () => start);
    const { setup, call, guest, owner, invite, acceptPath } = client(async (req) => app.fetch(req));
    const { a, b, first, second, students } = await setup();
    const grant = await invite(first, 'summary', start + 10);
    await call(acceptPath, guest, 'POST', { token: grant.token });
    db.run("UPDATE lg_identity_v1 SET payload='{}' WHERE entity='learner' AND id=?", [
      String(b.id)
    ]);
    expect(await call<unknown[]>(students, guest)).toEqual([
      { id: a.id, nickname: 'One', group: null, permissions: ['learning.summary.read'] }
    ]);
    await call(second + '/sessions', guest, 'GET', undefined, 403);
    await call(students, owner, 'GET', undefined, 500);
  } finally {
    db.close();
  }
});

test('a teacher link shows the learner, connects one device once and can be revoked before use', async () => {
  const db = new Database(':memory:');
  let now = start;
  try {
    const { app } = fixture(sqliteIdentity(db), () => now);
    const { setup, owner, guest, other, call, send, claimPath, bearer } = client(async (req) =>
      app.fetch(req)
    );
    const { a, first, second } = await setup();
    const previewPath = '/v1/pairings/preview';
    type Link = { id: string; claimToken: string; expiresAt: number };
    const make = () => call<Link>(first + '/devices/link', owner, 'POST', {});
    for (const user of [guest, other]) await call(first + '/devices/link', user, 'POST', {}, 403);
    await call(first + '/devices/link', null, 'POST', {}, 401);
    await call(first + '/devices/link', owner, 'POST', { code: '1' }, 400);

    const link = await make();
    expect(link.expiresAt).toBe(start + 60 * 60_000);
    const body = { claimToken: link.claimToken };
    // הצגה חוזרת, למשל תצוגה מקדימה, אינה מנצלת את הקישור.
    for (let i = 0; i < 2; i++)
      expect(await call<unknown>(previewPath, null, 'POST', body)).toEqual({
        nickname: 'One',
        expiresAt: link.expiresAt
      });
    expect(await call<unknown[]>(first + '/devices', owner)).toMatchObject([
      { id: link.id, claimExpiresAt: link.expiresAt }
    ]);
    const results = await Promise.all(
      Array.from({ length: 4 }, () => send(claimPath, null, 'POST', body))
    );
    const won = results.filter((r) => r.status === 200);
    expect(won).toHaveLength(1);
    expect(won[0].value).toMatchObject({ deviceId: link.id, learnerId: a.id, nickname: 'One' });
    await call(previewPath, null, 'POST', body, 400);
    expect((await call<object[]>(first + '/devices', owner))[0]).not.toHaveProperty(
      'claimExpiresAt'
    );
    expect(await call<unknown[]>(second + '/devices', owner)).toEqual([]);
    const { token } = won[0].value as { token: string };
    const status = async () =>
      (await app.fetch(new Request('http://localhost/v1/device', { headers: bearer(token) })))
        .status;
    expect(await status()).toBe(200);
    await call(first + '/devices/' + link.id, owner, 'DELETE');
    expect(await status()).toBe(401);

    const revoked = await make();
    await call(first + '/devices/' + revoked.id, owner, 'DELETE');
    const late = await make();
    now = late.expiresAt;
    for (const { claimToken } of [revoked, late])
      for (const path of [previewPath, claimPath])
        await call(path, null, 'POST', { claimToken }, 400);
  } finally {
    db.close();
  }
});

test('a learner class is optional, kept separately from the name and missing on older rows', async () => {
  const db = new Database(':memory:');
  try {
    const { app } = fixture(sqliteIdentity(db), () => start);
    const { setup, owner, call } = client(async (req) => app.fetch(req));
    const { students, a } = await setup();
    const added = await call<unknown>(students, owner, 'POST', { nickname: 'Dana Levi', group: 'A1' });
    expect(added).toMatchObject({ nickname: 'Dana Levi', group: 'A1' });
    await call(students, owner, 'POST', { nickname: 'x', group: '' }, 400);
    // שורה כפי שנשמרה לפני הוספת הכיתה.
    db.run(
      "UPDATE lg_identity_v1 SET payload=json_set(json_remove(payload,'$.group'),'$.schemaVersion',1) WHERE entity='learner' AND id=?",
      [String(a.id)]
    );
    const rows = await call<{ nickname: string; group: string | null }[]>(students, owner);
    expect(rows.map(({ nickname, group }) => [nickname, group]).sort()).toEqual([
      ['Dana Levi', 'A1'],
      ['One', null],
      ['Two', null]
    ]);
  } finally {
    db.close();
  }
});

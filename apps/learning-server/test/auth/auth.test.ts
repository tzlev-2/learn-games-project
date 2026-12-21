import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { id } from 'learning-platform';
import { createGoogleAuth, type AuthConfig, type TeacherAuth } from '../../src/auth';
import { googleSubject } from '../../src/auth/google';
import { createTestAuth, teachers } from './provider';

const origin = 'http://127.0.0.1:3100';
const login = '/api/auth/sign-in/social';
const logout = '/api/auth/sign-out';
const credentials = { provider: 'google', callbackURL: origin + '/' };
const headers = { origin, 'content-type': 'application/json' };

function post(path: string, body: unknown, extra: Record<string, string> = {}) {
  return new Request(origin + path, {
    method: 'POST',
    headers: { ...headers, ...extra },
    body: JSON.stringify(body)
  });
}

function me(cookie: string, extra: Record<string, string> = {}) {
  return new Request(origin + '/v1/me', {
    headers: { 'sec-fetch-site': 'same-origin', cookie, ...extra }
  });
}

async function sqlite(run: (config: AuthConfig, db: Database) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), 'lg-auth-'));
  const file = join(dir, 'auth.test.sqlite');
  const db = new Database(file);
  try {
    await run({ origin, secret: crypto.randomUUID(), storage: { kind: 'sqlite', file } }, db);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
}

async function start(auth: TeacherAuth, account: keyof typeof teachers | 'deny') {
  const loginResponse = await auth.handle(post(login, credentials));
  expect(loginResponse.status).toBe(200);
  expect(loginResponse.headers.get('cache-control')).toContain('no-store');
  const { url } = await loginResponse.json();
  expect(new URL(url).hostname).toBe('127.0.0.1');
  const selection = await fetch(url, {
    method: 'POST',
    body: new URLSearchParams({ account }),
    redirect: 'manual'
  });
  expect(selection.status).toBe(303);
  const target = selection.headers.get('location')!;
  expect(new URL(target).origin).toBe(origin);
  const cookie = loginResponse.headers.getSetCookie()[0].split(';')[0];
  return { target, cookie };
}

function finish(auth: TeacherAuth, { target, cookie }: { target: string; cookie: string }) {
  return auth.handle(new Request(target, { headers: { cookie, 'sec-fetch-site': 'cross-site' } }));
}

async function signIn(auth: TeacherAuth, account: keyof typeof teachers = 'owner') {
  const response = await finish(auth, await start(auth, account));
  expect(response.status).toBe(302);
  expect(response.headers.get('location')).toBe(origin + '/');
  expect(response.headers.get('cache-control')).toContain('no-store');
  const session = response.headers.getSetCookie().find((item) => item.includes('.session_token='))!;
  expect(session).toContain('HttpOnly');
  expect(session.toLowerCase()).toContain('samesite=lax');
  return session.split(';')[0];
}

function rejected(response: Response) {
  expect(response.headers.get('location')).toBe(origin + '/?error=authentication_failed');
  expect(response.headers.getSetCookie().some((c) => c.includes('.session_token='))).toBe(false);
}

async function persistentLogin(config: AuthConfig) {
  const first = await createTestAuth(config);
  const cookie = await signIn(first).finally(first.close);
  const reopened = await createTestAuth(config);
  try {
    const identity = await reopened.identify(me(cookie));
    expect(identity?.subject).toBe(
      'google:90f9d7c2dc3a74b071652feddec532207e1aad02a37030875aa70b9266e8a4e8'
    );
    expect(identity?.email).toBe(teachers.owner.email);
    expect(id.allows(identity?.subject)).toBe(true);
    const viewer = await reopened.identify(me(await signIn(reopened, 'viewer')));
    expect(viewer?.subject).not.toBe(identity?.subject);
    expect(viewer?.email).toBe(teachers.viewer.email);
    expect((await reopened.handle(post(logout, {}, { cookie }))).status).toBe(200);
    expect(await reopened.identify(me(cookie))).toBeNull();
  } finally {
    await reopened.close();
  }
}

test('SQLite persists the session across restarts, then revokes it without storing Google tokens', () =>
  sqlite(async (config, db) => {
    db.exec('CREATE TABLE "user" (id text); INSERT INTO "user" VALUES (\'unrelated\')');
    await persistentLogin(config);
    expect(db.query('SELECT id FROM "user"').get()).toEqual({ id: 'unrelated' });
    expect(db.query('SELECT version FROM lg_auth_migrations').all()).toEqual([{ version: 1 }]);
    expect(
      db
        .query(
          'SELECT id FROM lg_auth_account WHERE "accessToken" IS NOT NULL OR "idToken" IS NOT NULL OR "refreshToken" IS NOT NULL'
        )
        .all()
    ).toEqual([]);
  }));

const postgres = process.env.LG_TEST_AUTH_POSTGRES;
test.skipIf(!postgres)('dedicated PostgreSQL supports the same complete login', async () => {
  await persistentLogin({
    origin,
    storage: { kind: 'postgres', url: postgres! },
    secret: crypto.randomUUID()
  });
});

test('the production factory starts a minimal Google code flow and keeps secrets on the server', () =>
  sqlite(async (config) => {
    const clientSecret = crypto.randomUUID();
    const secure = 'https://teacher.example.test';
    const auth = await createGoogleAuth({
      ...config,
      origin: secure,
      clientId: 'test',
      clientSecret
    });
    try {
      const result = await auth.handle(
        new Request(secure + login, {
          method: 'POST',
          headers: { ...headers, origin: secure },
          body: JSON.stringify({ ...credentials, callbackURL: secure + '/' })
        })
      );
      const text = await result.text();
      expect(result.status).toBe(200);
      expect(text).not.toContain(clientSecret);
      expect(text).not.toContain(config.secret);
      expect(result.headers.getSetCookie()[0]).toContain('Secure');
      const url = new URL(JSON.parse(text).url);
      expect(url.origin).toBe('https://accounts.google.com');
      expect(url.searchParams.get('redirect_uri')).toBe(secure + '/api/auth/callback/google');
      expect(url.searchParams.get('scope')?.split(' ').sort()).toEqual(['email', 'openid']);
      expect(url.searchParams.get('response_type')).toBe('code');
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      expect(url.searchParams.has('nonce')).toBe(true);
      expect(url.searchParams.has('state')).toBe(true);
    } finally {
      await auth.close();
    }
  }));

test('new verified email keeps the same subject and an existing email cannot link another account', () =>
  sqlite(async (config) => {
    let changes = {};
    const auth = await createTestAuth(config, () => changes);
    try {
      const original = await auth.identify(me(await signIn(auth)));
      changes = { sub: 'other' };
      rejected(await finish(auth, await start(auth, 'owner')));
      changes = { email: 'new@example.test' };
      const next = await auth.identify(me(await signIn(auth)));
      expect(original?.subject).toBeDefined();
      expect(next?.subject).toBe(original?.subject);
      expect(next?.email).toBe('new@example.test');
      expect(googleSubject('different', teachers.owner.sub)).toBeNull();
      expect(googleSubject('google', 'Abc')).not.toBe(googleSubject('google', 'abc'));
      expect(id.allows(googleSubject('google', 'x'.repeat(255)))).toBeTrue();
    } finally {
      await auth.close();
    }
  }));

test('callback needs the browser state, matching token claims and verified email', () =>
  sqlite(async (config, db) => {
    let changes = {};
    const auth = await createTestAuth(config, () => changes);
    try {
      rejected(await finish(auth, await start(auth, 'deny')));
      const request = await start(auth, 'owner');
      rejected(await finish(auth, { ...request, cookie: '' }));
      for (const invalid of [
        { iss: 'https://example.test' },
        { aud: 'other' },
        { azp: 'other' },
        { exp: 1 },
        { email_verified: false },
        { nonce: 'different' },
        { sub: '' }
      ]) {
        changes = invalid;
        rejected(await finish(auth, await start(auth, 'owner')));
      }
      expect(db.query('SELECT id FROM lg_auth_session').all()).toEqual([]);
      expect(db.query('SELECT id FROM lg_auth_account').all()).toEqual([]);
    } finally {
      await auth.close();
    }
  }));

test('only teacher endpoints, exact origin, approved callback and valid sessions are accepted', () =>
  sqlite(async (config, db) => {
    const auth = await createTestAuth(config);
    try {
      const foreign = 'http://127.0.0.1:3188';
      for (const ref of [foreign, '', 'null'])
        expect((await auth.handle(post(login, credentials, { origin: ref }))).status).toBe(403);
      expect(
        (
          await auth.handle(
            new Request(origin + login, {
              method: 'POST',
              headers,
              body: ' '.repeat(4096) + JSON.stringify(credentials)
            })
          )
        ).status
      ).toBe(400);
      for (const fields of [
        { provider: 'github' },
        { callbackURL: foreign + '/' },
        { callbackURL: origin + '/game' },
        { idToken: { token: 'ignored' } },
        { scopes: ['profile'] },
        { additionalData: {} }
      ])
        expect((await auth.handle(post(login, { ...credentials, ...fields }))).status).toBe(400);
      for (const path of ['get-session', 'link-social', 'get-access-token', 'callback/other'])
        expect((await auth.handle(new Request(origin + '/api/auth/' + path))).status).toBe(404);

      const cookie = await signIn(auth, 'stranger');
      expect((await auth.handle(post(logout, {}, { cookie, origin: foreign }))).status).toBe(403);
      expect(await auth.identify(me(cookie, { origin: foreign }))).toBeNull();
      expect(await auth.identify(me(cookie, { 'sec-fetch-site': 'same-site' }))).toBeNull();
      expect(await auth.identify(me(cookie, { authorization: 'Bearer device' }))).toBeNull();
      expect(
        await auth.identify(new Request(foreign + '/v1/me', { headers: { cookie, origin } }))
      ).toBeNull();
      expect(
        await auth.identify(new Request(origin + '/v1/me', { headers: { cookie } }))
      ).toBeNull();
      expect(await auth.identify(me(cookie + 'changed'))).toBeNull();
      expect((await auth.identify(me(cookie)))?.email).toBe(teachers.stranger.email);
      db.exec("UPDATE lg_auth_session SET expiresAt = '2000-01-01T00:00:00Z'");
      expect(await auth.identify(me(cookie))).toBeNull();
    } finally {
      await auth.close();
    }
  }));

test('configuration and incompatible migration histories fail closed', () =>
  sqlite(async (config, db) => {
    const options = { ...config, clientId: 'test', clientSecret: crypto.randomUUID() };
    await expect(createGoogleAuth({ ...options, secret: '' })).rejects.toThrow('secret');
    await expect(createGoogleAuth({ ...options, clientId: '' })).rejects.toThrow('credentials');
    await expect(
      createGoogleAuth({ ...options, origin: 'http://teacher.example.test' })
    ).rejects.toThrow('origin');
    await expect(
      createGoogleAuth({ ...options, storage: { kind: 'sqlite', file: ':memory:' } })
    ).rejects.toThrow('persistent');
    await expect(
      createTestAuth({ ...config, origin: 'https://teacher.example.test' })
    ).rejects.toThrow('Isolated');
    db.exec('CREATE TABLE lg_auth_user (id text)');
    await expect(createGoogleAuth(options)).rejects.toThrow();
    expect(
      db.query("SELECT name FROM sqlite_master WHERE name='lg_auth_migrations'").get()
    ).toBeNull();
    db.exec('DROP TABLE lg_auth_user');
    await (await createGoogleAuth(options)).close();
    db.exec("INSERT INTO lg_auth_migrations VALUES (42, 'future')");
    await expect(createGoogleAuth(options)).rejects.toThrow('history');
    expect(db.query('SELECT version FROM lg_auth_migrations ORDER BY version').all()).toEqual([
      { version: 1 },
      { version: 42 }
    ]);
    db.exec('DELETE FROM lg_auth_migrations WHERE version=42; DROP TABLE lg_auth_session');
    await expect(createGoogleAuth(options)).rejects.toThrow('schema');
    expect(
      db.query("SELECT name FROM sqlite_master WHERE name='lg_auth_session'").get()
    ).toBeNull();
  }));

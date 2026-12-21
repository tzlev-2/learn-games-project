import { type } from 'arktype';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import type { google } from 'better-auth/social-providers';
import { googleSubject, verifiedGoogle } from './google';
import { connectAuth, type AuthStorage } from './storage';

export interface AuthConfig {
  origin: string;
  secret: string;
  storage: AuthStorage;
}

export interface TeacherAuth {
  handle(request: Request): Promise<Response>;
  identify(request: Request): Promise<{ subject: string; email: string } | null>;
  close(): Promise<void>;
}

const signIn = type({ '+': 'reject', provider: "'google'", callbackURL: 'string' });
const signOut = type({ '+': 'reject' });
const email = type('string.email');
const cookieHeaders = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };

function denied(status: number) {
  return Response.json(
    { ok: false, reason: 'authentication_failed' },
    { status, headers: cookieHeaders }
  );
}

// מונעים העברה של גוף בלתי מוגבל ושל שדות מחוץ לחוזה גם בבקשה בלי Content-Length.
async function readBody(request: Request): Promise<unknown> {
  if (!request.body) return null;
  const buffer = new Uint8Array(4096);
  let length = 0;
  const reader = request.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value.length > buffer.length - length) {
        await reader.cancel();
        return null;
      }
      buffer.set(value, length);
      length += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)));
  } catch {
    return null;
  }
}

function sameOrigin(request: Request, origin: string) {
  const source = request.headers.get('origin');
  const site = request.headers.get('sec-fetch-site');
  if (new URL(request.url).origin !== origin || request.headers.has('authorization')) return false;
  if ((source !== null && source !== origin) || (site && site !== 'same-origin')) return false;
  // בדפדפן אין בהכרח Origin בקריאות GET מאותו מקור.
  if (request.method === 'GET' || request.method === 'HEAD')
    return (
      source === origin ||
      site === 'same-origin' ||
      !!request.headers.get('referer')?.startsWith(origin + '/')
    );
  return source === origin;
}

function checkConfig({ origin, secret }: AuthConfig) {
  const url = new URL(origin);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    origin !== url.origin ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && local && process.env.NODE_ENV !== 'production'))
  )
    throw new Error('Invalid teacher origin');
  if (!secret || secret.trim().length < 32) throw new Error('Invalid Better Auth secret');
}

async function start(config: AuthConfig, provider: ReturnType<typeof google>) {
  const { origin, secret } = config;
  const { database, close } = await connectAuth(config.storage);
  try {
    const auth = betterAuth({
      baseURL: origin,
      basePath: '/api/auth',
      trustedOrigins: [origin],
      secret,
      database,
      logger: { disabled: true },
      telemetry: { enabled: false },
      plugins: [
        {
          id: 'learning-google',
          init: () => ({ context: { socialProviders: [verifiedGoogle(provider)] } })
        }
      ],
      advanced: {
        cookiePrefix: 'lg_teacher',
        useSecureCookies: origin.startsWith('https:'),
        defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' }
      },
      user: { modelName: 'lg_auth_user' },
      session: {
        modelName: 'lg_auth_session',
        cookieCache: { enabled: false },
        disableSessionRefresh: true
      },
      verification: { modelName: 'lg_auth_verification' },
      account: {
        modelName: 'lg_auth_account',
        accountLinking: { enabled: false },
        updateAccountOnSignIn: false,
        storeStateStrategy: 'database',
        storeAccountCookie: false
      },
      databaseHooks: {
        account: {
          create: {
            before: async (account) => ({
              data: { ...account, accessToken: null, refreshToken: null, idToken: null }
            })
          }
        }
      },
      onAPIError: { errorURL: origin + '/' }
    });
    const check = await getMigrations(auth.options);
    if (
      check.schemaProblems.length ||
      check.toBeCreated.length ||
      check.toBeAdded.length ||
      check.toBeAddedIndexes.length
    )
      throw new Error('Incompatible Better Auth schema');
    const { internalAdapter } = await auth.$context;
    return { auth, internalAdapter, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/** חיבור ספריית ההתחברות לחוזה המצומצם של שרת הלמידה. */
export async function createAdapter(
  config: AuthConfig,
  provider: ReturnType<typeof google>
): Promise<TeacherAuth> {
  checkConfig(config);
  const { origin } = config;
  const { auth, internalAdapter, close } = await start(config, provider);
  const session = (headers: Headers) =>
    auth.api.getSession({
      headers,
      query: { disableCookieCache: true, disableRefresh: true }
    });

  async function identify(request: Request) {
    if (!sameOrigin(request, origin)) return null;
    const current = await session(request.headers);
    if (
      !current?.user.emailVerified ||
      !email.allows(current.user.email) ||
      !(current.session.expiresAt.getTime() > Date.now())
    )
      return null;
    const accounts = await internalAdapter.findAccounts(current.user.id);
    if (accounts.length !== 1) return null;
    const subject = googleSubject(accounts[0].providerId, accounts[0].accountId);
    return subject ? { subject, email: current.user.email } : null;
  }

  async function handle(request: Request) {
    const { origin: target, pathname, search } = new URL(request.url);
    const source = request.headers.get('origin');
    if (
      target !== origin ||
      request.headers.has('authorization') ||
      (source !== null && source !== origin)
    )
      return denied(403);
    const callback = pathname === '/api/auth/callback/google' && request.method === 'GET';
    const login = pathname === '/api/auth/sign-in/social';
    if (!callback) {
      if ((!login && pathname !== '/api/auth/sign-out') || request.method !== 'POST')
        return denied(404);
      if (!sameOrigin(request, origin)) return denied(403);
      if (
        search ||
        request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !==
          'application/json'
      )
        return denied(400);
      const body = await readBody(request);
      if (login ? !signIn.allows(body) || body.callbackURL !== origin + '/' : !signOut.allows(body))
        return denied(400);
      const headers = new Headers(request.headers);
      headers.delete('content-length');
      headers.delete('transfer-encoding');
      request = new Request(request.url, { method: 'POST', headers, body: JSON.stringify(body) });
    }
    const result = await auth.handler(request);
    if (callback && result.headers.get('location') !== origin + '/') {
      return new Response(null, {
        status: 303,
        headers: { ...cookieHeaders, location: origin + '/?error=authentication_failed' }
      });
    }
    if (!callback && !result.ok) return denied(result.status);
    if (!callback && !login && (await session(request.headers))) return denied(503);
    for (const [name, value] of Object.entries(cookieHeaders)) result.headers.set(name, value);
    return result;
  }

  return {
    close,
    handle: (request) => handle(request).catch(() => denied(503)),
    identify: (request) => identify(request).catch(() => null)
  };
}

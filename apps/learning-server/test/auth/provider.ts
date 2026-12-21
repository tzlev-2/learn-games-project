import { validateAuthorizationCode } from 'better-auth/oauth2';
import { generateKeyPair, SignJWT, type JWTPayload } from 'jose';
import { createHash, randomBytes } from 'node:crypto';
import { createAdapter } from '../../src/auth/adapter';
import { googleProvider } from '../../src/auth/google';
import type { AuthStorage, TeacherAuth } from '../../src/auth';

export const teachers = {
  owner: { sub: 'synthetic-owner', email: 'owner@example.test' },
  viewer: { sub: 'synthetic-viewer', email: 'viewer@example.test' },
  stranger: { sub: 'synthetic-stranger', email: 'stranger@example.test' }
};
interface TestConfig {
  origin: string;
  storage: AuthStorage;
  secret?: string;
}
interface Grant {
  nonce: string;
  challenge: string;
  profile: { sub: string; email: string };
}

const chooser = `<!doctype html><meta charset="utf-8"><title>OAuth test</title>
  <form method="post">
    ${Object.entries(teachers)
      .map(([id, { email }]) => `<button name="account" value="${id}">${email}</button>`)
      .join('')}
    <button name="account" value="deny">Cancel</button>
  </form>`;
const invalid = () => Response.json({ error: 'invalid_request' }, { status: 400 });

/** שרת מקומי נפרד עם מפתחות חד־פעמיים. התהליך מול Better Auth זהה גם בדפדפן. */
export async function createTestAuth(
  { origin, storage, secret = randomBytes(32).toString('base64url') }: TestConfig,
  claims: () => JWTPayload = () => ({})
): Promise<TeacherAuth & { providerOrigin: string }> {
  if (
    process.env.NODE_ENV === 'production' ||
    !['localhost', '127.0.0.1'].includes(new URL(origin).hostname) ||
    (storage.kind === 'sqlite'
      ? !storage.file.endsWith('.test.sqlite')
      : storage.url !== process.env.LG_TEST_AUTH_POSTGRES)
  )
    throw new Error('Isolated local auth tests only');

  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const clientId = 'local-test';
  const clientSecret = crypto.randomUUID();
  const callback = origin + '/api/auth/callback/google';
  const grants = new Map<string, Grant>();

  async function exchange(request: Request) {
    const form = await request.formData();
    const code = String(form.get('code'));
    const grant = grants.get(code);
    grants.delete(code);
    if (
      !grant ||
      form.get('client_id') !== clientId ||
      form.get('client_secret') !== clientSecret ||
      form.get('redirect_uri') !== callback ||
      form.get('grant_type') !== 'authorization_code' ||
      createHash('sha256')
        .update(String(form.get('code_verifier')))
        .digest('base64url') !== grant.challenge
    )
      return invalid();
    const idToken = await new SignJWT({
      ...grant.profile,
      nonce: grant.nonce,
      azp: clientId,
      aud: clientId,
      iss: 'https://accounts.google.com',
      email_verified: true,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60,
      ...claims()
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'local' })
      .sign(privateKey);
    return Response.json({
      id_token: idToken,
      access_token: crypto.randomUUID(),
      token_type: 'Bearer'
    });
  }

  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === '/token' && request.method === 'POST') return exchange(request);
      const params = url.searchParams;
      const state = params.get('state');
      const nonce = params.get('nonce');
      const challenge = params.get('code_challenge');
      if (
        url.pathname !== '/authorize' ||
        !state ||
        !nonce ||
        !challenge ||
        params.get('code_challenge_method') !== 'S256' ||
        params.get('client_id') !== clientId ||
        params.get('redirect_uri') !== callback
      )
        return invalid();
      if (request.method === 'GET')
        return new Response(chooser, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'"
          }
        });
      if (request.method !== 'POST') return invalid();
      const id = (await request.formData()).get('account');
      const target = new URL(callback);
      target.searchParams.set('state', state);
      if (id === 'deny') target.searchParams.set('error', 'access_denied');
      else {
        const profile = Object.entries(teachers).find(([key]) => key === id)?.[1];
        if (!profile) return invalid();
        const code = crypto.randomUUID();
        grants.set(code, { nonce, challenge, profile });
        target.searchParams.set('code', code);
      }
      return Response.redirect(target, 303);
    }
  });

  try {
    const providerOrigin = server.url.origin;
    const google = googleProvider(clientId, clientSecret);
    const auth = await createAdapter(
      { origin, storage, secret },
      {
        ...google,
        idToken: { ...google.idToken, jwks: async () => publicKey },
        async createAuthorizationURL(input) {
          const request = await google.createAuthorizationURL(input);
          return new URL('/authorize' + request.search, providerOrigin);
        },
        validateAuthorizationCode: (input) =>
          validateAuthorizationCode({
            ...input,
            options: { clientId, clientSecret },
            tokenEndpoint: providerOrigin + '/token'
          })
      }
    );
    return {
      ...auth,
      providerOrigin,
      async close() {
        await server.stop(true);
        await auth.close();
      }
    };
  } catch (error) {
    await server.stop(true);
    throw error;
  }
}

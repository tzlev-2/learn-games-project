import { type } from 'arktype';
import { verifyProviderIdToken, type OAuthProvider } from 'better-auth/oauth2';
import { google, type GoogleProfile } from 'better-auth/social-providers';
import { createHash } from 'node:crypto';

const sub = type(/^[\x21-\x7e]{1,255}$/);
const profile = type({
  sub,
  email: 'string.email',
  email_verified: 'true',
  'azp?': 'string'
});

/** המזהה נשאר בתחום האורך והאלפבית של v1 גם אם sub ארוך. */
export function googleSubject(provider: string, accountId: string): string | null {
  if (provider !== 'google' || !sub.allows(accountId)) return null;
  return 'google:' + createHash('sha256').update(accountId).digest('hex');
}

/** בקשת זיהוי בסיסית עבור ממשק המורה. */
export function googleProvider(clientId: string, clientSecret: string) {
  return google({
    clientId,
    clientSecret,
    accessType: 'online',
    disableDefaultScope: true,
    scope: ['openid', 'email'],
    includeGrantedScopes: false,
    overrideUserInfoOnSignIn: true,
    requireEmailVerification: true,
    prompt: 'select_account'
  });
}

/** ספק הקוד של הספרייה, עם קישור אסימון הזהות לבקשת הכניסה המקורית. */
export function verifiedGoogle(provider: ReturnType<typeof google>): OAuthProvider<GoogleProfile> {
  return {
    ...provider,
    issuer: 'https://accounts.google.com',
    requiresIdTokenNonce: true,
    async createAuthorizationURL(input) {
      if (!input.idTokenNonce) throw new Error('Missing OIDC nonce');
      const url = await provider.createAuthorizationURL(input);
      url.searchParams.set('nonce', input.idTokenNonce);
      return url;
    },
    async getUserInfo(token) {
      const { idToken, expectedIdTokenNonce } = token;
      if (
        !idToken ||
        !expectedIdTokenNonce ||
        !(await verifyProviderIdToken(provider, idToken, expectedIdTokenNonce))
      )
        return null;
      const info = await provider.getUserInfo(token);
      if (!info || !profile.allows(info.data)) return null;
      const { email, azp } = info.data;
      if (azp !== undefined && azp !== provider.options.clientId) return null;
      return { data: info.data, user: { email, emailVerified: true, name: '' } };
    }
  };
}

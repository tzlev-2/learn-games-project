import { type } from 'arktype';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const claims = type({
  sub: /^[a-zA-Z0-9._:-]{1,120}$/,
  email: 'string.email',
  type: "'app'"
});

/** מזהה מורה מקומי לספק Access. אין מיזוג משתמשים על סמך דוא"ל. */
export function accessIdentity(issuer: string, audience: string) {
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !audience)
    throw Error('Invalid Access configuration');
  const keys = createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer));
  return async (request: Request) => {
    const assertion = request.headers.get('Cf-Access-Jwt-Assertion');
    if (!assertion || request.headers.has('authorization')) return null;
    try {
      const { payload } = await jwtVerify(assertion, keys, {
        issuer,
        audience,
        algorithms: ['RS256'],
        requiredClaims: ['exp', 'iat', 'sub', 'email']
      });
      if (claims.allows(payload)) return { subject: 'access:' + payload.sub, email: payload.email };
    } catch {
      // שגיאה באימות או בטעינת מפתחות אינה מאפשרת גישה.
    }
    return null;
  };
}

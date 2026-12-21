import { principal, type Principal } from 'learning-platform';
import { type } from 'arktype';

export type Authenticate = (request: Request) => Promise<Principal | null>;

// ספק מקומי לבדיקות והדגמה בלבד. הלקוח אינו בוחר את ההרשאות או את זהות התלמיד.
const access = type({
  '+': 'reject',
  token: type(/^[A-Za-z0-9._~-]{32,256}$/),
  actor: principal
}).array();
export function configuredAccess(raw: string | undefined): Authenticate {
  let entries: unknown;
  try {
    entries = JSON.parse(raw ?? '[]');
  } catch {
    throw new Error('LG_ACCESS');
  }
  if (
    !access.allows(entries) ||
    !entries.length ||
    new Set(entries.map((e) => e.token)).size !== entries.length
  )
    throw new Error('LG_ACCESS');
  return async (request) => {
    const auth = request.headers.get('authorization');
    return entries.find((e) => auth === 'Bearer ' + e.token)?.actor ?? null;
  };
}

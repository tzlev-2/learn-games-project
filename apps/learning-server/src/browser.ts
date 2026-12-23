/** הפרדת המקורות היא חלק מהחוזה. אין גישה לחשבון מורה דרך שרת המשחק. */
export type BrowserHandler = (request: Request) => Response | Promise<Response>;
type Surface = 'teacher' | 'game';
interface BrowserServices {
  auth: BrowserHandler;
  api: BrowserHandler;
  frontend: BrowserHandler;
}

const pairing = /^\/v1\/pairings(?:\/(?:claim|preview))?$/;
const devicePath =
  /^\/v1\/(?:device|workspaces\/[\w.:-]+\/learners\/[\w.:-]+\/(?:content(?:\/[\w.:-]+)?|media\/[\w.:-]+\/[\w.:-]+|sessions\/[\w.:-]+\/events))$/;
function permittedGameRequest(request: Request, path: string) {
  if (request.headers.has('cookie')) return false;
  if (pairing.test(path)) return request.method === 'POST' && !request.headers.has('authorization');
  if (!devicePath.test(path) || !request.headers.has('authorization')) return false;
  return (
    request.method === (path.endsWith('/events') && path.includes('/sessions/') ? 'POST' : 'GET')
  );
}

function deny(status = 403) {
  return Response.json(
    { ok: false, reason: status === 403 ? 'forbidden' : 'storage' },
    {
      status,
      headers: { 'cache-control': 'private, no-store' }
    }
  );
}

function protect(response: Response) {
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'private, no-store');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('referrer-policy', 'no-referrer');
  headers.set('cross-origin-resource-policy', 'same-origin');
  return new Response(response.body, { status: response.status, headers });
}

/** הכתובת מגיעה מתצורה מאומתת, לעולם לא מכותרות תיווך של הלקוח. */
export function browserEndpoint(
  surface: Surface,
  origin: string,
  { api, auth, frontend }: BrowserServices
): BrowserHandler {
  return async (request) => {
    try {
      const url = new URL(request.url);
      if (
        url.origin !== origin ||
        (request.headers.has('host') && request.headers.get('host') !== url.host)
      )
        return deny();
      const path = url.pathname;
      const teacher = surface === 'teacher';
      if (path.startsWith('/api/auth/')) {
        if (!teacher || request.headers.has('authorization')) return deny();
        // חזרת OAuth ב־GET יכולה להגיע מ־Google. הספרייה מאמתת state ומושב.
        if (request.method !== 'GET' && request.headers.get('origin') !== origin) return deny();
        return protect(await auth(request));
      }
      if (path.startsWith('/v1/') || path === '/health') {
        const source = request.headers.get('origin');
        if ((source !== null || request.method !== 'GET') && source !== origin) return deny();
        if (
          request.headers.has('sec-fetch-site') &&
          request.headers.get('sec-fetch-site') !== 'same-origin'
        )
          return deny();
        if (teacher) {
          if (request.headers.has('authorization') || path === '/v1/device' || pairing.test(path))
            return deny();
        } else if (!permittedGameRequest(request, path)) return deny();
        return protect(await api(request));
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return deny();
      if (teacher && path.startsWith('/games/')) return deny();
      return await frontend(request);
    } catch {
      return deny(503);
    }
  };
}

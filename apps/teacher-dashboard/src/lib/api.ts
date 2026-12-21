import { type } from 'arktype';
import { pin, type Pin, type Edition, type Resource } from 'learning-platform';
import { heads, edition } from './contracts';

export type Failure =
  | 'offline'
  | 'invalidResponse'
  | 'denied'
  | 'invalid'
  | 'expired'
  | 'missing'
  | 'conflict'
  | 'tooLarge'
  | 'busy'
  | 'unavailable'
  | 'unsupported';
export type Reply<T> = { ok: true; value: T } | { ok: false; reason: Failure };
export type ResponseTask<T> = Promise<Reply<T>>;
type Schema<T> = { allows: (value: unknown) => value is T };
type Write = { method: 'POST' | 'PUT'; body: object } | { method: 'DELETE' };
const envelope = type({ ok: 'true', value: 'unknown' });
const errors: Record<number, Failure> = {
  400: 'invalid',
  401: 'expired',
  403: 'denied',
  404: 'missing',
  409: 'conflict',
  413: 'tooLarge',
  415: 'unsupported',
  422: 'unsupported',
  429: 'busy'
};

export function newId() {
  return (
    'words-' +
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('')
  );
}

export const workspacePath = (id: string) => '/v1/workspaces/' + encodeURIComponent(id);
export const learnerPath = (workspace: string, id: string) =>
  workspacePath(workspace) + '/learners/' + encodeURIComponent(id);
export function mediaPath(workspace: string, resource: Resource) {
  if (resource.provider !== 'private' || ['.', '..'].includes(resource.key)) return null;
  return (
    workspacePath(workspace) +
    '/media/' +
    encodeURIComponent(resource.key) +
    '/' +
    encodeURIComponent(resource.version)
  );
}

/** ביטול משותף לכל בקשות התצוגה. יציאה מתצוגה מנתקת גם תוצאות מאוחרות. */
export function createClient(onExpired: () => void) {
  const controller = new AbortController();
  const { signal } = controller;
  async function send(path: string, write?: Write): ResponseTask<Response> {
    const payload = write && 'body' in write ? write.body : undefined;
    const binary = payload instanceof Blob;
    try {
      const response = await fetch(path, {
        signal,
        credentials: 'same-origin',
        mode: 'same-origin',
        cache: 'no-store',
        redirect: 'manual',
        method: write?.method ?? 'GET',
        headers: payload ? { 'Content-Type': binary ? payload.type : 'application/json' } : {},
        body: binary ? payload : JSON.stringify(payload)
      });
      if (signal.aborted) return { ok: false, reason: 'offline' };
      if (response.status === 401 && path.startsWith('/v1/') && path !== '/v1/me') onExpired();
      // Access מפנה לכניסה כשאין מושב. בקשות נתונים אינן עוקבות אחרי ההפניה.
      if (response.type === 'opaqueredirect' && path.startsWith('/v1/')) {
        if (path !== '/v1/me') onExpired();
        return { ok: false, reason: 'expired' };
      }
      return response.ok
        ? { ok: true, value: response }
        : { ok: false, reason: errors[response.status] ?? 'unavailable' };
    } catch {
      return { ok: false, reason: 'offline' };
    }
  }

  async function request<T>(path: string, schema: Schema<T>, write?: Write): ResponseTask<T> {
    const response = await send(path, write);
    if (!response.ok) return response;
    try {
      const data: unknown = await response.value.json();
      const value = path.startsWith('/api/auth/')
        ? data
        : envelope.allows(data)
          ? data.value
          : null;
      if (!signal.aborted && schema.allows(value)) return { ok: true, value };
    } catch {
      /* אין להציג בתקלות את גוף התגובה או את פרטי הבקשה */
    }
    return { ok: false, reason: 'invalidResponse' };
  }

  async function file(path: string, kind: 'image' | 'audio'): ResponseTask<Blob> {
    const response = await send(path);
    if (!response.ok) return response;
    try {
      const file = await response.value.blob();
      const allowed =
        kind === 'image' ? ['image/jpeg', 'image/png'] : ['audio/mpeg', 'audio/wav', 'audio/x-wav'];
      if (!signal.aborted && file.size && allowed.includes(file.type))
        return { ok: true, value: file };
    } catch {
      /* ביטול או תוכן שגוי */
    }
    return { ok: false, reason: 'invalidResponse' };
  }

  async function list(path: string): ResponseTask<Pin[]> {
    const rows: Pin[] = [];
    const seen = new Set<string>();
    for (;;) {
      const last = rows.at(-1);
      const page = await request(
        path + (last ? '?after=' + encodeURIComponent(last.id) : ''),
        heads
      );
      if (!page.ok) return page;
      for (const row of page.value) {
        if (seen.has(row.id)) return { ok: false, reason: 'invalidResponse' };
        rows.push(row);
        seen.add(row.id);
      }
      if (page.value.length < 100) return { ok: true, value: rows };
    }
  }

  async function read(root: string, ref: Pin): ResponseTask<Edition> {
    const result = await request(
      root + '/content/' + encodeURIComponent(ref.id) + '?revision=' + ref.revision,
      edition
    );
    return result.ok && result.value.revision !== ref.revision
      ? { ok: false, reason: 'invalidResponse' }
      : result;
  }

  async function assign(root: string, source: Pin, expectedRevision: number) {
    return request(root + '/content/' + encodeURIComponent(source.id) + '/assign', pin, {
      method: 'POST',
      body: {
        schemaVersion: 1,
        expectedRevision,
        source: { id: source.id, revision: source.revision }
      }
    });
  }

  return { request, list, read, file, assign, close: () => controller.abort(), signal };
}

export type Client = ReturnType<typeof createClient>;

/** מגבילים את מספר הקריאות במקביל גם כשיש דפי תוצאות רבים. */
export async function collect<T>(
  refs: Pin[],
  load: (ref: Pin) => ResponseTask<T>
): ResponseTask<T[]> {
  const values: T[] = [];
  for (let i = 0; i < refs.length; i += 6) {
    const chunk = await Promise.all(refs.slice(i, i + 6).map(load));
    for (const result of chunk) {
      if (!result.ok) return result;
      values.push(result.value);
    }
  }
  return { ok: true, value: values };
}

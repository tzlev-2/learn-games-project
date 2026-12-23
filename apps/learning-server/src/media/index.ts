import { Hono, type Context } from 'hono';
import {
  allowed,
  fail,
  id,
  ok,
  pin,
  principal,
  type Edition,
  type Failure,
  type Key,
  type Principal,
  type Resource,
  type Result,
  type Scope
} from 'learning-platform';
import {
  maxUploadBytes,
  mayAttach,
  privateResource,
  referencedAs,
  type MediaKind,
  type MediaStore
} from '../../../../packages/learning-platform/src/media';
import {
  prepareUpload,
  supportedMime
} from '../../../../packages/learning-platform/src/media/upload';
import type { Authenticate } from '../access';

export { r2MediaStore } from '../../../../packages/platform-storage/src/media/r2';
export type { MediaStore };

interface MediaOptions {
  store: Pick<MediaStore, 'create' | 'read'>;
  authenticate: Authenticate;
  now: () => number;
  readContent(actor: Principal, key: Key, revision: number): Promise<Result<Edition>>;
  available?(workspaceId: string, resource: Resource): Promise<boolean>;
  /** מונה יומי למורה. ללא הגדרה אין הגבלה. */
  admit?(subject: string): Promise<boolean>;
}

const statuses = {
  invalid: 400,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  gap: 409,
  too_large: 413,
  unsupported: 422,
  corrupt: 500,
  future: 409,
  storage: 503,
  unauthorized: 401,
  rate_limited: 429
} as const satisfies Record<Failure | 'unauthorized' | 'rate_limited', number>;

function error(c: Context, reason: keyof typeof statuses) {
  return c.json({ ok: false, reason }, statuses[reason]);
}

// גם כשיש Content-Length בודקים בפועל את מספר הבתים בזמן הקריאה.
async function readBody(request: Request): Promise<Result<Uint8Array>> {
  const size = request.headers.get('content-length');
  if (size !== null && !/^\d+$/.test(size)) return fail('invalid');
  if (size !== null && Number(size) > maxUploadBytes) return fail('too_large');
  if (!request.body || request.headers.has('content-encoding')) return fail('invalid');
  const reader = request.body.getReader();
  try {
    let length = 0;
    let bytes = new Uint8Array(Number(size));
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const next = length + value.length;
      if (next > maxUploadBytes) {
        await reader.cancel();
        return fail('too_large');
      }
      if (next > bytes.length) {
        const grown = new Uint8Array(Math.min(maxUploadBytes, Math.max(next, bytes.length * 2)));
        grown.set(bytes);
        bytes = grown;
      }
      bytes.set(value, length);
      length = next;
    }
    if (!length || (size !== null && length !== Number(size))) return fail('invalid');
    return ok(bytes.subarray(0, length));
  } catch {
    return fail('invalid');
  } finally {
    reader.releaseLock();
  }
}

function contentPin(request: Request) {
  const query = new URL(request.url).searchParams;
  const ids = query.getAll('contentId');
  const revisions = query.getAll('revision');
  if (ids.length !== 1 || revisions.length !== 1 || !/^[1-9]\d{0,9}$/.test(revisions[0]))
    return null;
  const value = { id: ids[0], revision: Number(revisions[0]) };
  return pin.allows(value) ? value : null;
}

/** נתיבים פרטיים בלבד. בודקים מחדש הרשאות והקצאה בכל קריאה, כולל גרסאות עבר. */
export function createMediaApi({
  store,
  authenticate,
  now,
  readContent,
  available,
  admit
}: MediaOptions) {
  const app = new Hono();
  const workspace = '/v1/workspaces/:workspace';
  const file = '/media/:key/:version';

  async function mediaPolicy(
    actor: Principal,
    scope: Scope,
    ref: Resource,
    kind?: MediaKind
  ): Promise<boolean> {
    if (!mayAttach(actor, scope) || !privateResource.allows(ref)) return false;
    if (available && !(await available(scope.workspaceId, ref))) return false;
    const record = await store.read(scope.workspaceId, ref);
    return record.ok && (kind === undefined || record.value.metadata.mime.startsWith(kind + '/'));
  }

  type Handler = (c: Context, actor: Principal, scope: Scope) => Promise<Response>;
  function authorized(permission: Principal['permissions'][number], handler: Handler) {
    return async (c: Context) => {
      c.header('Cache-Control', 'private, no-store');
      c.header('X-Content-Type-Options', 'nosniff');
      c.header('Cross-Origin-Resource-Policy', 'same-origin');
      try {
        const actor = await authenticate(c.req.raw);
        if (!principal.allows(actor)) return error(c, 'unauthorized');
        const workspaceId = c.req.param('workspace');
        const learnerId = c.req.param('learner') ?? '';
        if (!id.allows(workspaceId) || (permission === 'content.read' && !id.allows(learnerId)))
          return error(c, 'invalid');
        const scope = { workspaceId, learnerId };
        if (!allowed(actor, scope, permission)) return error(c, 'forbidden');
        return await handler(c, actor, scope);
      } catch {
        return error(c, 'storage');
      }
    };
  }

  app.post(
    workspace + '/media',
    authorized('library.publish', async (c, actor, scope) => {
      const mime = c.req.header('content-type');
      if (!supportedMime(mime)) return error(c, 'invalid');
      if (admit && !(await admit(actor.subject))) return error(c, 'rate_limited');
      const data = await readBody(c.req.raw);
      if (!data.ok) return error(c, data.reason);
      const prepared = prepareUpload(
        {
          workspaceId: scope.workspaceId,
          key: crypto.randomUUID(),
          subject: actor.subject,
          receivedAt: now()
        },
        mime,
        data.value
      );
      if (!prepared.ok) return error(c, prepared.reason);
      const written = await store.create(prepared.value);
      return written.ok ? c.json(written) : error(c, written.reason);
    })
  );

  async function serve(c: Context, actor: Principal, scope: Scope) {
    const ref = { provider: 'private', key: c.req.param('key'), version: c.req.param('version') };
    if (!privateResource.allows(ref)) return error(c, 'invalid');
    let kind: MediaKind | undefined;
    if (scope.learnerId) {
      const expected = contentPin(c.req.raw);
      if (!expected) return error(c, 'invalid');
      const edition = await readContent(actor, { ...scope, id: expected.id }, expected.revision);
      if (!edition.ok) return error(c, edition.reason);
      if (edition.value.revision !== expected.revision) return error(c, 'corrupt');
      kind = referencedAs(edition.value, ref);
      if (!kind) return error(c, 'forbidden');
    }
    if (available && !(await available(scope.workspaceId, ref))) return error(c, 'not_found');
    const result = await store.read(scope.workspaceId, ref);
    if (!result.ok) return error(c, result.reason);
    const { bytes, metadata } = result.value;
    if (kind && !metadata.mime.startsWith(kind + '/')) return error(c, 'corrupt');
    c.header('Content-Type', metadata.mime);
    c.header('Content-Length', String(bytes.length));
    return c.body(bytes);
  }

  app.get(workspace + file, authorized('library.read', serve));
  app.get(workspace + '/learners/:learner' + file, authorized('content.read', serve));
  return { app, mediaPolicy };
}

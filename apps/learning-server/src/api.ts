import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import {
  batch,
  id,
  principal,
  type Batch,
  type Failure,
  type Key,
  type Principal,
  type Result
} from 'learning-platform';
import { services, type Dependencies } from './service';
import type { Authenticate } from './access';

type Api = { Variables: { actor: Principal } };
const statuses = {
  invalid: 400,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  gap: 409,
  unsupported: 422,
  too_large: 413,
  corrupt: 500,
  future: 409,
  storage: 503
} as const satisfies Record<Failure, number>;

function send(c: Context, result: Result<unknown>) {
  return result.ok ? c.json(result) : c.json(result, statuses[result.reason]);
}
function key(c: Context): Key {
  return {
    workspaceId: c.req.param('workspace')!,
    learnerId: c.req.param('learner') ?? '',
    id: c.req.param('id') ?? ''
  };
}
async function body(c: Context) {
  if (c.req.header('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    return null;
  try {
    return await c.req.json<unknown>();
  } catch {
    return null;
  }
}

export function createApi(
  deps: Dependencies & {
    authenticate: Authenticate;
    acceptsBatch?: (session: string, input: Batch) => boolean;
    /** מונה יומי לפרסום והקצאה. ללא הגדרה אין הגבלה. */
    admitPublication?: (subject: string) => Promise<boolean>;
  }
) {
  const app = new Hono<Api>();
  const service = services(deps);
  app.onError((_error, c) => c.json({ ok: false, reason: 'storage' }, 503));
  app.get('/health', (c) => c.json({ ok: true }));
  app.use('/v1/*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    const actor = await deps.authenticate(c.req.raw);
    if (!principal.allows(actor)) return c.json({ ok: false, reason: 'unauthorized' }, 401);
    c.set('actor', actor);
    return next();
  });
  app.use(
    '/v1/*',
    bodyLimit({
      maxSize: 128 * 1024,
      onError: (c) => c.json({ ok: false, reason: 'too_large' }, 413)
    })
  );
  const workspace = '/v1/workspaces/:workspace';
  const student = workspace + '/learners/:learner';
  app.use(workspace + '/*', async (c, next) => {
    if (!id.allows(c.req.param('workspace'))) return c.json({ ok: false, reason: 'invalid' }, 400);
    if (c.get('actor').workspaceId !== c.req.param('workspace'))
      return c.json({ ok: false, reason: 'forbidden' }, 403);
    return next();
  });
  // פרמטרים נקראים רק לאחר התאמת הנתיב המלא.
  const route =
    (handler: (c: Context<Api>, actor: Principal, k: Key) => Promise<Result<unknown>>) =>
    async (c: Context<Api>) => {
      if (!Object.values(c.req.param()).every((v) => id.allows(v)))
        return c.json({ ok: false, reason: 'invalid' }, 400);
      return send(c, await handler(c, c.get('actor'), key(c)));
    };
  const list = (domain: 'content' | 'sessions') =>
    route(async (c, actor, k) => {
      const after = c.req.query('after');
      return after !== undefined && !id.allows(after)
        ? { ok: false, reason: 'invalid' }
        : service.list(actor, k, domain, after);
    });
  // נספרים רק ניסיונות של מי שמורשה לפרסם ביעד. סירוב הרשאה נשאר באחריות השירות.
  const publication = (handler: Parameters<typeof route>[0]) => async (c: Context<Api>) => {
    const actor = c.get('actor');
    const permitted = actor.permissions.some(
      (p) => p === (c.req.param('learner') ? 'content.publish' : 'library.publish')
    );
    if (permitted && deps.admitPublication && !(await deps.admitPublication(actor.subject)))
      return c.json({ ok: false, reason: 'rate_limited' }, 429);
    return route(handler)(c);
  };
  for (const path of [workspace + '/content', student + '/content']) {
    app.get(path, list('content'));
    app.put(
      path + '/:id',
      publication(async (c, a, k) => service.write(a, k, await body(c)))
    );
    app.get(
      path + '/:id',
      route(async (c, a, k) => {
        const v = c.req.query('revision');
        if (v !== undefined && (!/^[1-9]\d{0,9}$/.test(v) || Number(v) > 2147483647))
          return { ok: false, reason: 'invalid' };
        return service.read(a, k, v ? Number(v) : undefined);
      })
    );
  }
  app.post(
    student + '/content/:id/assign',
    publication(async (c, a, k) => service.copy(a, k, await body(c)))
  );
  app.get(student + '/sessions', list('sessions'));
  app.post(
    student + '/sessions/:id/events',
    route(async (c, a, k) => {
      const input = await body(c);
      if (deps.acceptsBatch && (!batch.allows(input) || !deps.acceptsBatch(k.id, input)))
        return { ok: false, reason: 'invalid' };
      return service.receive(a, k, input);
    })
  );
  app.get(
    student + '/sessions/:id/events',
    route(async (_c, a, k) => service.inspect(a, k, true))
  );
  app.get(
    student + '/sessions/:id/summary',
    route(async (_c, a, k) => service.inspect(a, k, false))
  );
  return app;
}

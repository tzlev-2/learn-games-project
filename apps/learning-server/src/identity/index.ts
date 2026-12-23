import { Hono, type Context, type Handler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { id, time, type Scope } from 'learning-platform/identity';
import { authenticator, device } from './access';
import { pairingService } from './pairing';
import { visibilityService } from './visibility';
import { workspaceService } from './workspaces';
import { teacher, Rejection, statuses, type IdentityOptions, type User } from './support';

export type { IdentityOptions } from './support';

function reject(c: Context, reason: keyof typeof statuses) {
  c.header('Cache-Control', 'private, no-store');
  return c.json({ ok: false, reason }, statuses[reason]);
}

const limit = bodyLimit({ maxSize: 4096, onError: (c) => reject(c, 'too_large') });

async function body(c: Context): Promise<unknown> {
  if (c.req.header('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new Rejection('invalid');
  try {
    const data = await c.req.json<unknown>();
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch {
    /* קלט לא תקין */
  }
  throw new Rejection('invalid');
}

const workspaces = '/v1/workspaces';
const learners = workspaces + '/:workspace/learners';
const student = learners + '/:learner';
const invitations = student + '/invitations';
const devices = student + '/devices';
const visibility = student + '/visibility';

/** רושמים ביישום המארח לפני נתיבי המדיה והתוכן. בדיקת מקור הבקשה באחריות המארח. */
export function createIdentityApi(options: IdentityOptions) {
  if (
    (options.deviceLifetimeMs !== null &&
      (!time.allows(options.deviceLifetimeMs) || !options.deviceLifetimeMs)) ||
    typeof options.identify !== 'function' ||
    typeof options.now !== 'function' ||
    !options.store
  )
    throw new Error('identity configuration');
  const app = new Hono();
  const workspace = workspaceService(options);
  const pairing = pairingService(options);
  const display = visibilityService(options);

  app.onError((error, c) => reject(c, error instanceof Rejection ? error.reason : 'storage'));
  function route(handle: (c: Context) => Promise<unknown>): Handler {
    return async (c) => {
      c.header('Cache-Control', 'private, no-store');
      if (!Object.values(c.req.param()).every((v) => id.allows(v))) return reject(c, 'invalid');
      const value = await handle(c);
      return c.json({ ok: true, value });
    };
  }
  function authenticated(
    handle: (c: Context, user: User, scope: Scope) => Promise<unknown>,
    owner = false
  ) {
    return route(async (c) => {
      const current = await teacher(c.req.raw, options.identify);
      if (!current) throw new Rejection('unauthorized');
      const scope = {
        workspaceId: c.req.param('workspace') ?? '',
        learnerId: c.req.param('learner') ?? ''
      };
      if (owner) await workspace.requireOwner(current.subject, scope);
      return handle(c, current, scope);
    });
  }
  const manage = (handle: Parameters<typeof authenticated>[0]) => authenticated(handle, true);

  app.get(
    '/v1/me',
    authenticated((_c, user) => workspace.me(user))
  );
  app.post(
    workspaces,
    limit,
    authenticated(async (c, user) => workspace.create(user.subject, await body(c)))
  );
  app.get(
    learners,
    authenticated((_c, user, scope) => workspace.learners(user.subject, scope.workspaceId))
  );
  app.post(
    learners,
    limit,
    manage(async (c, user, scope) => workspace.add(user.subject, scope.workspaceId, await body(c)))
  );
  app.post(
    '/v1/invitations/accept',
    limit,
    authenticated(async (c, user) => workspace.accept(user, await body(c)))
  );
  app.get(
    invitations,
    manage((_c, _user, scope) => workspace.invitations(scope))
  );
  app.post(
    invitations,
    limit,
    manage(async (c, user, scope) => workspace.invite(user.subject, scope, await body(c)))
  );
  app.delete(
    invitations + '/:id',
    manage((c, user, scope) => workspace.revoke(user.subject, scope, c.req.param('id')!))
  );
  app.get(
    devices,
    manage((_c, _user, scope) => pairing.list(scope))
  );
  app.post(
    devices,
    limit,
    manage(async (c, user, scope) => pairing.approve(scope, user.subject, await body(c)))
  );
  app.post(
    devices + '/link',
    limit,
    manage(async (c, user, scope) => pairing.link(scope, user.subject, await body(c)))
  );
  app.delete(
    devices + '/:id',
    manage((c, user, scope) => pairing.revoke(scope, user.subject, c.req.param('id')!))
  );

  app.get(
    visibility,
    manage((_c, _user, scope) => display.hidden(scope))
  );
  app.put(
    visibility,
    limit,
    manage(async (c, _user, scope) => display.change(scope, await body(c)))
  );

  function anonymous(handle: (input: unknown) => Promise<unknown>) {
    return route(async (c) => {
      const { headers } = c.req.raw;
      if (headers.has('cookie') || headers.has('authorization'))
        throw new Rejection('unauthorized');
      return handle(await body(c));
    });
  }
  app.post('/v1/pairings', limit, anonymous(pairing.start));
  app.post('/v1/pairings/preview', limit, anonymous(pairing.preview));
  app.post('/v1/pairings/claim', limit, anonymous(pairing.claim));
  app.get(
    '/v1/device',
    route(async (c) => {
      const current = await device(c.req.raw, options);
      if (!current) throw new Rejection('unauthorized');
      return current;
    })
  );
  return { app, authenticate: authenticator(options) };
}

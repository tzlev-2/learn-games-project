import type { Principal, Scope } from 'learning-platform';
import {
  id,
  ownerPermissions,
  paired,
  permissionsFor,
  type IdentityStore,
  type Document
} from 'learning-platform/identity';
import type { Authenticate } from '../access';
import { hash, instant, teacher, unwrap, type IdentityOptions } from './support';

function path(request: Request) {
  try {
    const [, version, workspaces, workspaceId, section, key, resource, target, detail] = new URL(
      request.url
    ).pathname
      .split('/')
      .map(decodeURIComponent);
    if (version !== 'v1' || workspaces !== 'workspaces' || !id.allows(workspaceId)) return null;
    if (section === 'media' || section === 'content') return { workspaceId, learnerId: '' };
    if (
      section !== 'learners' ||
      !id.allows(key) ||
      !['media', 'content', 'sessions'].includes(resource)
    )
      return null;
    const inspect =
      resource === 'sessions' &&
      detail === 'events' &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      id.allows(target);
    return { workspaceId, learnerId: key, session: inspect ? target : undefined };
  } catch {
    return null;
  }
}

export async function audit(
  store: IdentityStore,
  scope: Scope,
  subject: string,
  at: number,
  action: Document<'audit'>['action'],
  allowed: boolean,
  target: string | null
) {
  return unwrap(
    await store.write(
      {
        schemaVersion: 1,
        entity: 'audit',
        id: crypto.randomUUID(),
        subject,
        at,
        workspaceId: scope.workspaceId,
        learnerId: scope.learnerId,
        action,
        allowed,
        target
      },
      0
    )
  );
}

export async function device(request: Request, { store, now }: IdentityOptions) {
  if (request.headers.has('cookie')) return null;
  const token = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return null;
  const pair = unwrap(await store.pairing('device', await hash('device', token)))?.value;
  if (!pair?.activation) return null;
  const approval = paired(pair, instant(now));
  if (!approval) return null;
  const workspace = unwrap(await store.get('workspace', approval.workspaceId))?.value;
  if (workspace?.created.subject !== approval.subject) return null;
  const learner = unwrap(await store.get('learner', approval.learnerId))?.value;
  if (!learner || learner.workspaceId !== approval.workspaceId || !paired(pair, instant(now)))
    return null;
  return {
    workspaceId: learner.workspaceId,
    learnerId: learner.id,
    deviceId: pair.id,
    nickname: learner.nickname,
    expiresAt: approval.expiresAt
  };
}

async function teacherActor(
  options: IdentityOptions,
  subject: string,
  scope: Scope
): Promise<Principal> {
  const { store, now } = options;
  const { workspaceId, learnerId } = scope;
  const denied: Principal = { subject, workspaceId, learners: [], permissions: [] };
  const workspace = unwrap(await store.get('workspace', workspaceId))?.value;
  if (!workspace) return denied;
  const owner = workspace.created.subject === subject;
  if (!learnerId)
    return owner ? { ...denied, permissions: ['library.read', 'library.publish'] } : denied;
  const grants = owner
    ? []
    : unwrap(await store.memberships(subject, workspaceId, learnerId)).filter(
        (grant) => grant.created.subject === workspace.created.subject
      );
  const permissions = owner
    ? [...ownerPermissions]
    : permissionsFor(subject, scope, grants, instant(now));
  if (!permissions.length) return denied;
  const learner = unwrap(await store.get('learner', learnerId))?.value;
  if (!learner || learner.workspaceId !== workspaceId) return denied;
  return { subject, workspaceId, learners: [learnerId], permissions };
}

/** זהות מצומצמת לנתיב יחיד. בהיעדר הרשאה אין מסלול חלופי דרך עוגייה או כותרת אחרת. */
export function authenticator(options: IdentityOptions): Authenticate {
  return async (request) => {
    const scope = path(request);
    if (!scope) return null;
    let actor: Principal;
    let auditScope: Scope = scope;
    let auditTarget = scope.session ?? null;
    if (request.headers.has('authorization')) {
      const current = await device(request, options);
      if (!current) return null;
      // גם סירוב בנתיב זר נשמר רק אצל התלמיד שאליו המכשיר משויך.
      auditScope = current;
      const matches =
        current.workspaceId === scope.workspaceId && current.learnerId === scope.learnerId;
      if (!matches) auditTarget = null;
      actor = {
        subject: current.deviceId,
        workspaceId: current.workspaceId,
        learners: matches ? [current.learnerId] : [],
        permissions: matches ? ['content.read', 'learning.record'] : []
      };
    } else {
      const current = await teacher(request, options.identify);
      if (!current) return null;
      actor = await teacherActor(options, current.subject, scope);
    }
    if (scope.session) {
      const recorded = await audit(
        options.store,
        auditScope,
        actor.subject,
        instant(options.now),
        actor.permissions.includes('learning.typing.read') ? 'typing' : 'events',
        actor.permissions.includes('learning.events.read'),
        auditTarget
      );
      // מחיקה שהחלה אחרי אימות ההרשאה חוסמת גם את כתיבת הבקרה וגם את הקריאה.
      if (!recorded) {
        if (request.headers.has('authorization')) return null;
        return { ...actor, learners: [], permissions: [] };
      }
    }
    return actor;
  };
}

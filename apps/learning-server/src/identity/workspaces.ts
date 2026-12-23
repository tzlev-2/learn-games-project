import { type } from 'arktype';
import {
  active,
  email,
  label,
  ownerPermissions,
  permissionsFor,
  role,
  time,
  workspaceKind,
  type Document,
  type Scope
} from 'learning-platform/identity';
import { audit } from './access';
import { daily, limits } from './limits';
import {
  committed,
  hash,
  instant,
  Rejection,
  secret,
  token,
  unwrap,
  type IdentityOptions,
  type User
} from './support';

const workspaceRequest = type({ '+': 'reject', name: label, kind: workspaceKind });
const learnerRequest = type({ '+': 'reject', nickname: label, 'group?': label.or('null') });
const invitationRequest = type({ '+': 'reject', email, role, expiresAt: time });
const acceptRequest = type({ '+': 'reject', token });

function summary({ id, name, kind, created }: Document<'workspace'>, subject: string) {
  return { id, name, kind, owner: created.subject === subject };
}

export function workspaceService({ store, now }: IdentityOptions) {
  async function me({ subject, email }: User) {
    const own = unwrap(await store.owned(subject));
    const grants = unwrap(await store.memberships(subject));
    const visible = new Map(own.map((w) => [w.id, summary(w, subject)]));
    for (const grant of grants) {
      const at = instant(now);
      if (visible.has(grant.workspaceId) || !permissionsFor(subject, grant, [grant], at).length)
        continue;
      const workspace = unwrap(await store.get('workspace', grant.workspaceId))?.value;
      if (!workspace || workspace.created.subject !== grant.created.subject) continue;
      const learner = unwrap(await store.get('learner', grant.learnerId))?.value;
      if (learner?.workspaceId === workspace.id)
        visible.set(workspace.id, summary(workspace, subject));
    }
    return { subject, email, workspaces: [...visible.values()] };
  }

  async function create(subject: string, input: unknown) {
    if (!workspaceRequest.allows(input)) throw new Rejection('invalid');
    await daily(store, 'workspaces', subject, instant(now));
    if (unwrap(await store.owned(subject)).length >= limits.workspaces)
      throw new Rejection('rate_limited');
    const id = crypto.randomUUID();
    committed(
      await store.write(
        {
          ...input,
          schemaVersion: 1,
          entity: 'workspace',
          id,
          created: { subject, at: instant(now) }
        },
        0
      )
    );
    return { ...input, id, owner: true };
  }

  async function requireOwner(subject: string, scope: Scope) {
    const workspace = unwrap(await store.get('workspace', scope.workspaceId))?.value;
    if (workspace?.created.subject !== subject) {
      if (scope.learnerId) await audit(store, scope, subject, instant(now), 'manage', false, null);
      throw new Rejection('forbidden');
    }
    if (scope.learnerId) {
      const learner = unwrap(await store.get('learner', scope.learnerId))?.value;
      if (learner?.workspaceId !== scope.workspaceId) throw new Rejection('not_found');
    }
  }

  async function learners(subject: string, workspaceId: string) {
    const workspace = unwrap(await store.get('workspace', workspaceId))?.value;
    if (!workspace) throw new Rejection('forbidden');
    const owner = workspace.created.subject === subject;
    const membership = new Map<string, Document<'invitation'>[]>();
    if (!owner) {
      const grants = unwrap(await store.memberships(subject, workspaceId));
      const at = instant(now);
      for (const grant of grants) {
        if (
          grant.created.subject !== workspace.created.subject ||
          !active(grant, at) ||
          grant.accepted?.subject !== subject ||
          grant.accepted.at > at
        )
          continue;
        const group = membership.get(grant.learnerId) ?? [];
        group.push(grant);
        membership.set(grant.learnerId, group);
      }
      if (!membership.size) throw new Rejection('forbidden');
    }
    const rows = unwrap(
      await store.learners(workspaceId, owner ? undefined : [...membership.keys()])
    );
    const at = instant(now);
    const result = rows.flatMap(({ id, nickname, group }) => {
      const permissions = owner
        ? [...ownerPermissions]
        : permissionsFor(subject, { workspaceId, learnerId: id }, membership.get(id) ?? [], at);
      return permissions.length ? [{ id, nickname, group, permissions }] : [];
    });
    if (!owner && !result.length) throw new Rejection('forbidden');
    return result;
  }

  async function add(subject: string, workspaceId: string, input: unknown) {
    if (!learnerRequest.allows(input)) throw new Rejection('invalid');
    await daily(store, 'learners', subject, instant(now));
    if (unwrap(await store.learners(workspaceId)).length >= limits.learners)
      throw new Rejection('rate_limited');
    const id = crypto.randomUUID();
    const profile = { nickname: input.nickname, group: input.group ?? null };
    committed(
      await store.write(
        {
          ...profile,
          schemaVersion: 2,
          entity: 'learner',
          workspaceId,
          id,
          created: { subject, at: instant(now) }
        },
        0
      )
    );
    return { ...profile, id, permissions: [...ownerPermissions] };
  }

  async function invite(subject: string, scope: Scope, input: unknown) {
    const at = instant(now);
    if (!invitationRequest.allows(input) || input.expiresAt <= at) throw new Rejection('invalid');
    await daily(store, 'invitations', subject, at);
    const token = secret();
    const id = crypto.randomUUID();
    committed(
      await store.write(
        {
          ...scope,
          ...input,
          schemaVersion: 1,
          entity: 'invitation',
          id,
          tokenHash: await hash('invitation', token),
          created: { subject, at },
          accepted: null,
          revoked: null
        },
        0
      )
    );
    return { id, token };
  }

  async function accept(user: User, input: unknown) {
    if (!acceptRequest.allows(input)) throw new Rejection('invalid');
    const row = unwrap(await store.invitation(await hash('invitation', input.token)));
    const at = instant(now);
    if (
      !row ||
      row.value.accepted ||
      !active(row.value, at) ||
      row.value.email.toLowerCase() !== user.email.toLowerCase()
    )
      throw new Rejection('forbidden');
    committed(
      await store.write({ ...row.value, accepted: { subject: user.subject, at } }, row.revision)
    );
    return { id: row.value.workspaceId };
  }

  async function invitations(scope: Scope) {
    const rows = unwrap(await store.invitations(scope));
    const at = instant(now);
    return rows
      .filter((row) => active(row, at))
      .map(({ id, email, role, expiresAt, accepted }) => ({
        id,
        email,
        role,
        expiresAt,
        accepted: !!accepted
      }));
  }

  async function revoke(subject: string, scope: Scope, id: string) {
    const row = unwrap(await store.get('invitation', id));
    if (
      !row ||
      row.value.revoked ||
      row.value.workspaceId !== scope.workspaceId ||
      row.value.learnerId !== scope.learnerId
    )
      throw new Rejection('not_found');
    committed(
      await store.write({ ...row.value, revoked: { subject, at: instant(now) } }, row.revision)
    );
    return true;
  }

  return { me, create, requireOwner, learners, add, invite, accept, invitations, revoke };
}

import type { Principal } from '../schemas/v1';
import type { Result, Scope } from '../contracts';
import type { Document, Entity } from './migrations';

export * from './migrations';
export { id } from '../schemas/v1';
export { fail, ok } from '../contracts';
export type { Result, Scope } from '../contracts';
export { time, email, label, workspaceKind, role } from './schemas/v1';
export { retentionDays } from './schemas/privacy-v1';

export interface Stored<K extends Entity> {
  revision: number;
  value: Document<K>;
}

type Read<T> = Promise<Result<T>>;
type Many<K extends Entity> = Read<Document<K>[]>;
type One<K extends Entity> = Read<Stored<K> | null>;

/** קריאה עדכנית וכתיבה אטומית רק על הגרסה שנקראה. אפס מציין יצירה בלבד. */
export interface IdentityStore {
  get<K extends Entity>(entity: K, id: string): One<K>;
  owned(subject: string): Many<'workspace'>;
  learners(workspaceId: string, ids?: readonly string[]): Many<'learner'>;
  memberships(subject: string, workspaceId?: string, learnerId?: string): Many<'invitation'>;
  invitations(scope: Scope): Many<'invitation'>;
  devices(scope: Scope): Many<'pairing'>;
  invitation(tokenHash: string): One<'invitation'>;
  pairing(by: 'code' | 'claim' | 'device', hash: string): One<'pairing'>;
  expirePending(now: number): Read<boolean>;
  write(document: Document, expectedRevision: number): Read<boolean>;
  /** חסימה לפני מחיקת המאגרים האחרים. הסיום מותר רק אחרי הצלחתם. */
  beginErasure(scope: Scope): Read<'started' | 'pending' | 'done'>;
  finishErasure(scope: Scope): Read<boolean>;
  /** על המארח לאמת בעלות בסביבה לפני חשיפת מזהים או שינוי מדיניות. */
  pendingErasures(workspaceId: string): Read<string[]>;
  retention(scope: Scope): Read<number | null>;
  setRetention(scope: Scope, days: number | null): Read<boolean>;
}

type Permission = Principal['permissions'][number];
export const ownerPermissions = [
  'library.read',
  'library.publish',
  'content.read',
  'content.publish',
  'learning.summary.read',
  'learning.events.read',
  'learning.typing.read'
] as const satisfies readonly Permission[];

export function active(invitation: Document<'invitation'>, now: number) {
  return !invitation.revoked && invitation.created.at <= now && now < invitation.expiresAt;
}

/** מחשבים את רמת הקריאה רק אחרי חיתוך לפי זהות, סביבה, תלמיד ותוקף. */
export function permissionsFor(
  subject: string,
  scope: Scope,
  grants: readonly Document<'invitation'>[],
  now: number
): Permission[] {
  const valid = grants.filter(
    (grant) =>
      grant.workspaceId === scope.workspaceId &&
      grant.learnerId === scope.learnerId &&
      grant.accepted?.subject === subject &&
      grant.accepted.at <= now &&
      active(grant, now)
  );
  if (!valid.length) return [];
  const permissions: Permission[] = ['learning.summary.read'];
  if (valid.some((grant) => grant.role !== 'summary')) permissions.push('learning.events.read');
  if (valid.some((grant) => grant.role === 'typing')) permissions.push('learning.typing.read');
  return permissions;
}

export function paired(pairing: Document<'pairing'>, now: number) {
  const { approval, activation, revoked, claimExpiresAt } = pairing;
  if (
    !approval ||
    revoked ||
    approval.at > now ||
    (approval.expiresAt !== null && now >= approval.expiresAt)
  )
    return null;
  return (activation ? activation.at <= now : now < claimExpiresAt) ? approval : null;
}

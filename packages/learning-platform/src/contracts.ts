import type { Principal, Resource, storedPublication, storedBatch } from './schemas/v1';
export type Failure =
  | 'invalid'
  | 'unsupported'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'gap'
  | 'storage'
  | 'corrupt'
  | 'too_large';
export type Result<T> =
  | { ok: true; value: T }
  | { ok: false; reason: Failure; nextSequence?: number };
export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = (reason: Failure, nextSequence?: number): Result<never> =>
  nextSequence === undefined ? { ok: false, reason } : { ok: false, reason, nextSequence };

export type Scope = { workspaceId: string; learnerId: string };
export type Key = Scope & { id: string };
// הערך הריק שמור לספרייה. מזהי תלמידים עוברים אימות שאוסר ערך ריק.
export const library = (workspaceId: string): Scope => ({ workspaceId, learnerId: '' });
export type RecordVersion = { revision: number; payload: unknown };
export type Head = { id: string; revision: number };
type AsyncResult<T> = Promise<Result<T>>;
type Listing = (scope: Scope, after?: string) => AsyncResult<Head[]>;

// כתיבה מתאפשרת רק אם הגרסה הצפויה היא הגרסה האחרונה. אין דריסה או שמירה חלקית.
export interface ContentStore {
  get(key: Key, revision?: number): AsyncResult<RecordVersion | null>;
  publish(
    key: Key,
    expectedRevision: number,
    payload: typeof storedPublication.infer
  ): AsyncResult<boolean>;
  list: Listing;
}
export interface TrackingStore {
  history(key: Key): AsyncResult<RecordVersion[]>;
  append(
    key: Key,
    expectedRevision: number,
    payload: typeof storedBatch.infer
  ): AsyncResult<boolean>;
  list: Listing;
}
export type Stores = { content: ContentStore; tracking: TrackingStore };
export type MediaPolicy = (
  actor: Principal,
  scope: Scope,
  reference: Resource,
  usage?: 'image' | 'audio'
) => Promise<boolean>;

export function allowed(
  actor: Principal,
  scope: Scope,
  permission: Principal['permissions'][number]
) {
  return (
    actor.workspaceId === scope.workspaceId &&
    actor.permissions.includes(permission) &&
    (scope.learnerId === '' || actor.learners === '*' || actor.learners.includes(scope.learnerId))
  );
}

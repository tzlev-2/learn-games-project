import type { Principal, Resource, Observation } from './schemas/v1';
import type { StoredBatch, StoredPublication } from './documents';
import type { Checkpoint } from './continuation';
export type Failure =
  | 'invalid'
  | 'unsupported'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'gap'
  | 'storage'
  | 'corrupt'
  | 'future'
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
  publish(key: Key, expectedRevision: number, payload: StoredPublication): AsyncResult<boolean>;
  /** מסירים קבצים פרטיים ייחודיים לפני מחיקת ההקצאות. הסרה חוזרת של קובץ חסר חייבת להצליח. */
  eraseLearner(scope: Scope, remove: (ref: Resource) => AsyncResult<boolean>): AsyncResult<boolean>;
  /** הגנה גם מקריאה ישירה של קובץ שהוחזר מגיבוי לאחר המחיקה. */
  mediaErased(workspaceId: string, ref: Resource): AsyncResult<boolean>;
  list: Listing;
}
// האינדקס מחזיר רק אירועים שהתבקשו לפי מזהה, מיקום או ניסיון אחרון בשאלה.
export interface Snapshot {
  checkpoint: Checkpoint | null;
  matches: Observation[];
}
export interface TrackingStore {
  /** מוחק את כל המפגשים והמידע הנגזר וחוסם קליטה חוזרת באותו תחום. */
  eraseLearner(scope: Scope): AsyncResult<boolean>;
  /** מחזיר false אם המפגש חסר או התקדם מאז בחירתו לניקוי. */
  eraseSession(key: Key, expectedRevision: number): AsyncResult<boolean>;
  // null מציין שיש לאמת את המקור לפני שימוש באינדקס. ספק ישן יכול להישאר במסלול השחזור.
  resume?(key: Key, probes: readonly Observation[]): AsyncResult<Snapshot | null>;
  rebuild?(key: Key, rows: RecordVersion[], checkpoint: Checkpoint): AsyncResult<boolean>;
  history(key: Key): AsyncResult<RecordVersion[]>;
  append(
    key: Key,
    expectedRevision: number,
    payload: StoredBatch,
    checkpoint?: Checkpoint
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

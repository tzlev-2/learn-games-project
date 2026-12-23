import type { Scope, Batch, Pin } from 'learning-platform';
import type * as v4 from './schemas/connection-v4';
import type * as v3 from './schemas/connection-v3';
import type * as v2 from './schemas/connection-v2';
import type * as queue from './schemas/queue-v2';
import type * as v1 from './schemas/v1';

export type Device = typeof v2.device.infer;
export type Grant = typeof v2.claim.infer;
export type Challenge = typeof v1.challenge.infer;
export type Offer = typeof v1.offer.infer;
export type Connection = typeof v4.connection.infer;
export type Game = keyof Connection['tracking'];
export type Library = typeof v1.library.infer;
export type Collection = typeof v1.collection.infer;
export type Cursor = typeof queue.cursor.infer;
export type Envelope = typeof queue.envelope.infer;
export type Target = Scope & { deviceId: string };
export const letters = { gameId: 'find-letter-game', skillId: 'letter-recognition' } as const;
export type Activity =
  | { gameId: 'wordys-game'; skillId: 'spelling'; content: Pin }
  | (typeof letters & { content?: never });
type StoredActivity = Omit<Batch, 'events' | 'schemaVersion'>;
export type EventBatch = Batch & Activity;

export function connectionFor(grant: Grant, wordys = false): Connection {
  return { ...connectionV3(grant, wordys), schemaVersion: 4, letterProfile: null };
}

export function connectionV3(grant: Grant, wordys: boolean): typeof v3.connection.infer {
  return {
    schemaVersion: 3,
    grant,
    tracking: {
      'wordys-game': { enabled: wordys, revision: 0 },
      'find-letter-game': { enabled: false, revision: 0 }
    }
  };
}

export function accepts(game: Game, activity: StoredActivity) {
  if (activity.gameId !== game) return false;
  return game === 'wordys-game'
    ? activity.skillId === 'spelling' && !!activity.content
    : game === letters.gameId && activity.skillId === letters.skillId && !('content' in activity);
}

export function target({ workspaceId, learnerId, deviceId }: Target): Target {
  return { workspaceId, learnerId, deviceId };
}
export function sameTarget(a: Target, b: Target) {
  return (
    a.workspaceId === b.workspaceId && a.learnerId === b.learnerId && a.deviceId === b.deviceId
  );
}
export function sameActivity(a: StoredActivity, b: StoredActivity) {
  return (
    a.gameId === b.gameId &&
    a.skillId === b.skillId &&
    a.content?.id === b.content?.id &&
    a.content?.revision === b.content?.revision
  );
}
export function grantActive(grant: Grant, now: number) {
  return grant.expiresAt === null || now < grant.expiresAt;
}
export function sameGrant(a: Grant, b: Grant) {
  return sameTarget(a, b) && a.expiresAt === b.expiresAt && a.token === b.token;
}

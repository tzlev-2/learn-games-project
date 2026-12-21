import type { Scope, Batch, Pin } from 'learning-platform';
import type * as v1 from './schemas/v1';

export type Device = typeof v1.device.infer;
export type Grant = typeof v1.claim.infer;
export type Challenge = typeof v1.challenge.infer;
export type Connection = typeof v1.connection.infer;
export type Library = typeof v1.library.infer;
export type Collection = typeof v1.collection.infer;
export type Cursor = typeof v1.cursor.infer;
export type Envelope = typeof v1.envelope.infer;
export type Target = Scope & { deviceId: string };
export type Activity = { gameId: string; skillId: string; content: Pin };
export type EventBatch = Batch & { content: Pin };

export function target({ workspaceId, learnerId, deviceId }: Target): Target {
  return { workspaceId, learnerId, deviceId };
}
export function sameTarget(a: Target, b: Target) {
  return (
    a.workspaceId === b.workspaceId && a.learnerId === b.learnerId && a.deviceId === b.deviceId
  );
}
export function sameActivity(a: Activity, b: Omit<Batch, 'events' | 'schemaVersion'>) {
  return (
    a.gameId === b.gameId &&
    a.skillId === b.skillId &&
    a.content.id === b.content?.id &&
    a.content.revision === b.content.revision
  );
}
export function sameGrant(a: Grant, b: Grant) {
  return sameTarget(a, b) && a.expiresAt === b.expiresAt && a.token === b.token;
}

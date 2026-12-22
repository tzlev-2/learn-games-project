import { type } from 'arktype';
import { batch, id, pin } from 'learning-platform';

const stream = {
  workspaceId: id,
  learnerId: id,
  deviceId: id,
  session: id,
  schemaVersion: '2'
} as const;

// כל מסמך ישן עם הפניה לתוכן נשאר קריא. רק פעילות האותיות יכולה להופיע בלעדיה.
function readable(activity: { gameId: string; skillId: string; content?: unknown }) {
  return (
    !!activity.content ||
    (!('content' in activity) &&
      activity.gameId === 'find-letter-game' &&
      activity.skillId === 'letter-recognition')
  );
}

export const cursor = type({
  '+': 'reject',
  ...stream,
  gameId: id,
  skillId: id,
  'content?': pin,
  written: '1 <= number.integer <= 2147483647',
  confirmed: '0 <= number.integer <= 2147483647'
}).narrow((c) => c.confirmed <= c.written && readable(c));

export const envelope = type({
  '+': 'reject',
  ...stream,
  value: batch
}).narrow(
  ({ value }) =>
    readable(value) &&
    value.events.every((e, i) => e.sequence === value.events[0].sequence + i) &&
    new Set(value.events.map((e) => e.id)).size === value.events.length
);

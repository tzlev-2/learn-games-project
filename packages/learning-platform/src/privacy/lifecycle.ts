import { type } from 'arktype';
import { fail, ok, type RecordVersion, type Scope } from '../contracts';
import { id, type Publication } from '../schemas/v1';
import { time } from '../identity/schemas/v1';
import { retentionDays } from '../identity/schemas/privacy-v1';
import { readStoredBatch, readStoredPublication } from '../documents';
import { restore } from '../tracking';
import { defaultActivities } from '../activities';
import { validItems } from '../content';

const target = { '+': 'reject', workspaceId: id, learnerId: id } as const;
export const changeRetention = type({ ...target, retentionDays });
export const cleanup = type({
  ...target,
  confirm: "'cleanup'",
  retentionDays: retentionDays.exclude('null'),
  before: time
});
export const erase = type({ ...target, confirm: "'erase'" });

export function matchesTarget(scope: Scope, input: Scope) {
  return scope.workspaceId === input.workspaceId && scope.learnerId === input.learnerId;
}

/** מספר ימים מלאים של 24 שעות מזמן קבלת האצווה בשרת. אין תקופת ברירת מחדל. */
export function cutoff(now: number, retentionDays: number | null) {
  return retentionDays === null ? null : Math.max(0, now - retentionDays * 86_400_000);
}

export function acceptsCleanup(
  input: typeof cleanup.infer,
  now: number,
  retentionDays: number | null
) {
  const latest = cutoff(now, retentionDays);
  return latest !== null && retentionDays === input.retentionDays && input.before <= latest;
}

/** אין לייצא את שולח האצווה. תאריך המפגש לניקוי הוא המאוחר מכל מועדי הקליטה. */
export function sessionData(sessionId: string, rows: RecordVersion[]) {
  const state = restore(sessionId, rows, defaultActivities);
  if (!state.ok) return state;
  if (!state.value) return fail('conflict');
  let receivedAt = 0;
  for (const row of rows) {
    const doc = readStoredBatch(row.payload);
    if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
    receivedAt = Math.max(receivedAt, doc.value.receivedAt);
  }
  const { info, events } = state.value;
  return ok({
    id: sessionId,
    gameId: info.gameId,
    skillId: info.skillId,
    ...(info.content ? { content: info.content } : {}),
    receivedAt,
    events
  });
}

// בוחרים את השדות של מסמך הלמידה. אין מעבירים כותרות אחסון או הפניות פרטיות למדיה.
function withoutMedia(value: Publication): Publication {
  return {
    schemaVersion: 1,
    title: value.title,
    ...(value.source ? { source: value.source } : {}),
    items: value.items.map(({ audio, ...item }) => {
      if (item.type !== 'word') return item;
      const { image, ...word } = item;
      return word;
    })
  };
}

export function assignmentData(contentId: string, row: RecordVersion) {
  const doc = readStoredPublication(row.payload);
  if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
  if (!validItems(doc.value.value.items)) return fail('corrupt');
  return ok({
    id: contentId,
    revision: row.revision,
    receivedAt: doc.value.receivedAt,
    value: withoutMedia(doc.value.value)
  });
}

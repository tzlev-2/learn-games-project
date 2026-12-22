import { type } from 'arktype';
import { id, type Scope } from 'learning-platform';
import { learnerExportV1, type LearnerExport } from 'learning-platform/privacy';
import { type Client, learnerPath } from './api';
import { deleted, type Learner } from './contracts';

const count = type('0 <= number.integer <= 9007199254740991');
const summary = type({
  '+': 'reject',
  workspaceId: id,
  learnerId: id,
  nickname: learnerExportV1.get('nickname'),
  sessions: count,
  events: count,
  assignments: count,
  versions: count,
  devices: count,
  invitations: count,
  retentionDays: learnerExportV1.get('retentionDays'),
  eligible: count,
  before: '-8640000000000000 <= number.integer <= 8640000000000000 | null'
}).narrow((s) =>
  s.retentionDays === null
    ? s.before === null && s.eligible === 0
    : s.before !== null && s.eligible <= s.sessions
);
export type PrivacySummary = typeof summary.infer;
export const pendingErasures = id.array().narrow((ids) => new Set(ids).size === ids.length);
export const cleanupResult = type({ '+': 'reject', removed: count });
export const privacyPath = ({ workspaceId, learnerId }: Scope) =>
  learnerPath(workspaceId, learnerId) + '/privacy';

/** הסיכום חייב להתאים לבחירה כולה גם כאשר אותו כינוי משותף לשני תלמידים. */
export function summaryFor(workspaceId: string, { id, nickname }: Learner) {
  // נתוני התלמיד נשארים בבקשה הבודדת, מחוץ לסכמה המשותפת.
  return {
    allows(s: unknown): s is PrivacySummary {
      return (
        summary.allows(s) &&
        s.workspaceId === workspaceId &&
        s.learnerId === id &&
        s.nickname === nickname
      );
    }
  };
}

/** מעתיקים רק את המזהים, גם כשהמקור הוא סיכום מלא של התלמיד. */
export function scopeOf({ workspaceId, learnerId }: Scope): Scope {
  return { workspaceId, learnerId };
}

export function eraseLearner(client: Client, target: Scope) {
  return client.request(privacyPath(target) + '/erase', deleted, {
    method: 'POST',
    body: { ...scopeOf(target), confirm: 'erase' }
  });
}

/** הדפדפן מוריד רק את תוכן המסמך המאומת, בלי כינוי בשם הקובץ. */
export function downloadExport(
  value: LearnerExport
): { ok: true } | { ok: false; reason: 'downloadFailed' } {
  try {
    const blob = new Blob([JSON.stringify(value)], { type: 'application/json' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    try {
      link.href = url;
      link.download = 'learner-v1-' + value.exportedAt + '.json';
      link.click();
      return { ok: true };
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  } catch {
    return { ok: false, reason: 'downloadFailed' };
  }
}

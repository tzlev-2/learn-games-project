import {
  library,
  mediaRefs,
  readEdition,
  type ContentStore,
  type Head,
  type TrackingStore,
  type Resource,
  type Scope
} from 'learning-platform';
import { readLearnerExport } from 'learning-platform/privacy';
import {
  acceptsCleanup,
  assignmentData,
  cutoff,
  sessionData,
  type cleanup
} from '../../../../packages/learning-platform/src/privacy/lifecycle';
import type { ProductOptions } from '../product';
import { audit } from '../identity/access';
import { instant, Rejection, unwrap } from '../identity/support';

export type PrivacyOptions = ProductOptions & { now: () => number };

async function heads(list: ContentStore['list'], scope: Scope) {
  const all: Head[] = [];
  const seen = new Set<string>();
  for (;;) {
    const more = unwrap(await list(scope, all.at(-1)?.id));
    for (const head of more) {
      if (seen.has(head.id)) throw new Rejection('corrupt');
      seen.add(head.id);
      all.push(head);
    }
    if (more.length < 100) return all;
  }
}

/** בזמן מחיקה חלקית גם נתיב הקובץ הישיר של הבעלים חייב להגן על מדיה אישית.
 * מתירים רק הפניות שעדיין משותפות לספרייה או לתלמיד פעיל. */
export function guardMedia({ identity, content }: Pick<ProductOptions, 'identity' | 'content'>) {
  async function referenced(scope: Scope, ref: Resource) {
    for (const entry of await heads(content.list, scope)) {
      for (let revision = entry.revision; revision > 0; revision--) {
        const row = unwrap(await content.get({ ...scope, id: entry.id }, revision));
        const data = unwrap(readEdition(row));
        if (
          mediaRefs(data).some(
            (item) =>
              item.provider === ref.provider && item.key === ref.key && item.version === ref.version
          )
        )
          return true;
      }
    }
    return false;
  }
  return async (workspaceId: string, ref: Resource) => {
    if (unwrap(await content.mediaErased(workspaceId, ref))) return false;
    const pending = unwrap(await identity.pendingErasures(workspaceId));
    if (!pending.length || (await referenced(library(workspaceId), ref))) return true;
    for (const { id } of unwrap(await identity.learners(workspaceId))) {
      if (!pending.includes(id) && (await referenced({ workspaceId, learnerId: id }, ref)))
        return true;
    }
    return false;
  };
}

// חסימת מפגש שנוקה אינה ביטול צימוד. הלקוח מבודד סתירות מסירה, אך 403
// עלול לגרום לו לטהר גם את שאר התוכן המורשה של המכשיר.
export function deviceTracking(store: TrackingStore): TrackingStore {
  const conflict = { ok: false, reason: 'conflict' } as const;
  const resume = store.resume?.bind(store);
  return {
    ...store,
    async append(...args) {
      const saved = await store.append(...args);
      return !saved.ok && saved.reason === 'forbidden' ? conflict : saved;
    },
    resume:
      resume &&
      (async (...args) => {
        const result = await resume(...args);
        return !result.ok && result.reason === 'forbidden' ? conflict : result;
      })
  };
}

/** מעטפת מחזור החיים. הכניסה אליה מוגבלת לבעל הסביבה בשכבת הבקשה. */
export function privacyService({ identity, content, tracking, media, now }: PrivacyOptions) {
  async function learner(scope: Scope) {
    const current = unwrap(await identity.get('learner', scope.learnerId))?.value;
    if (current?.workspaceId !== scope.workspaceId) throw new Rejection('not_found');
    return current;
  }

  async function sessions(scope: Scope, includeData: boolean, before: number | null) {
    const eligible: Head[] = [];
    const data = [];
    let events = 0;
    const entries = await heads(tracking.list, scope);
    for (const head of entries) {
      const rows = unwrap(await tracking.history({ ...scope, id: head.id }));
      if (rows.length !== head.revision) throw new Rejection('conflict');
      const session = unwrap(sessionData(head.id, rows));
      if (before !== null && session.receivedAt < before) eligible.push(head);
      if (includeData) data.push(session);
      events += session.events.length;
    }
    return { data, events, eligible, count: entries.length };
  }

  async function overview(scope: Scope) {
    const retentionDays = unwrap(await identity.retention(scope));
    const before = cutoff(instant(now), retentionDays);
    const history = await sessions(scope, false, before);
    const publications = await heads(content.list, scope);
    const devices = unwrap(await identity.devices(scope)).length;
    const invitations = unwrap(await identity.invitations(scope)).length;
    const { nickname } = await learner(scope);
    return {
      ...scope,
      nickname,
      sessions: history.count,
      events: history.events,
      assignments: publications.length,
      versions: publications.reduce((sum, item) => sum + item.revision, 0),
      devices,
      invitations,
      retentionDays,
      before,
      eligible: history.eligible.length
    };
  }

  async function exportData(scope: Scope, subject: string) {
    const retentionDays = unwrap(await identity.retention(scope));
    const history = await sessions(scope, true, null);
    const assignments = [];
    for (const entry of await heads(content.list, scope)) {
      for (let revision = 1; revision <= entry.revision; revision++) {
        const row = unwrap(await content.get({ ...scope, id: entry.id }, revision));
        if (!row || row.revision !== revision) throw new Rejection('conflict');
        assignments.push(unwrap(assignmentData(entry.id, row)));
      }
    }
    const display = unwrap(await identity.get('visibility', scope.learnerId));
    const hidden = display?.value.hidden ?? [];
    const { nickname, group } = await learner(scope);
    const exportedAt = instant(now);
    const document = readLearnerExport({
      schemaVersion: 1,
      nickname,
      ...(group !== null && { group }),
      exportedAt,
      retentionDays,
      sessions: history.data,
      assignments,
      ...(hidden.length && { hidden })
    });
    if (!document.ok) throw new Rejection('corrupt');
    if (!(await audit(identity, scope, subject, exportedAt, 'manage', true, 'export')))
      throw new Rejection('conflict');
    // אם המחיקה התחילה בזמן הרכבת הקובץ, אין למסור את העותק שבזיכרון.
    await learner(scope);
    return document.value;
  }

  async function clean(scope: Scope, input: typeof cleanup.infer) {
    if (!tracking.eraseSession) throw new Rejection('unsupported');
    async function verify() {
      const days = unwrap(await identity.retention(scope));
      if (!acceptsCleanup(input, instant(now), days)) throw new Rejection('conflict');
    }
    await verify();
    const { eligible } = await sessions(scope, false, input.before);
    let removed = 0;
    for (const entry of eligible) {
      await verify();
      const key = { ...scope, id: entry.id };
      if (!unwrap(await tracking.eraseSession(key, entry.revision)))
        throw new Rejection('conflict');
      removed++;
    }
    return { removed };
  }

  async function eraseLearner(scope: Scope) {
    if (!tracking.eraseLearner || !content.eraseLearner) throw new Rejection('unsupported');
    // עצירה בין מאגרים משאירה חסימה עמידה ורשומת המשך. אין ביטול חלקי של מחיקה.
    unwrap(await identity.beginErasure(scope));
    // גם אחרי סיום יש לוודא את שני הספקים. בשחזור מבוקר ייתכן שאחד מהם הוחלף בעותק ישן.
    if (!unwrap(await tracking.eraseLearner(scope))) throw new Rejection('storage');
    const erased = await content.eraseLearner(scope, (ref) => media.remove(scope.workspaceId, ref));
    if (!unwrap(erased)) throw new Rejection('storage');
    if (!unwrap(await identity.finishErasure(scope))) throw new Rejection('storage');
    return true;
  }

  return { learner, overview, exportData, clean, eraseLearner };
}

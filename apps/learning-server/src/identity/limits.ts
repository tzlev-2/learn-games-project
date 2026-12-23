import type { IdentityStore } from 'learning-platform/identity';
import { hash, Rejection, unwrap } from './support';

/** גבולות לכל חשבון מורה. נדיבים לעבודה רגילה וחוסמים מילוי אוטומטי של האחסון. */
export const limits = {
  pairingsPerMinute: 600,
  workspaces: 20,
  workspacesPerDay: 10,
  learners: 200,
  learnersPerDay: 200,
  invitationsPerDay: 100,
  linksPerDay: 300,
  uploadsPerDay: 300,
  publicationsPerDay: 1000
} as const;
const day = 24 * 60 * 60_000;

// מונה מתמיד משותף לכל מופעי השרת. גם בתחרות, בלי כתיבה מוצלחת אין בדיקת קוד.
export async function attempt(
  store: IdentityStore,
  id: string,
  at: number,
  max: number,
  duration: number
) {
  for (let retry = 0; retry < 8; retry++) {
    const row = unwrap(await store.get('attempts', id));
    const previous = row && row.value.until > at ? row.value : null;
    if (previous && previous.count >= max) break;
    if (
      unwrap(
        await store.write(
          {
            schemaVersion: 1,
            entity: 'attempts',
            id,
            count: (previous?.count ?? 0) + 1,
            until: previous?.until ?? at + duration
          },
          row?.revision ?? 0
        )
      )
    )
      return;
  }
  throw new Rejection('rate_limited');
}

type Daily = 'workspaces' | 'learners' | 'invitations' | 'links' | 'uploads' | 'publications';
/** המונה נכתב לפני הפעולה. לכן גם בקשות מקבילות אינן עוברות את הגבול היומי. */
export async function daily(store: IdentityStore, kind: Daily, subject: string, at: number) {
  await attempt(
    store,
    kind + ':' + (await hash('attempts', subject)),
    at,
    limits[`${kind}PerDay`],
    day
  );
}

import { fail, ok, type ContentStore, type Head, type Result, type Scope } from 'learning-platform';
import { defaultCollections, defaultEdition, isDefault } from 'learning-platform/defaults';
import type { IdentityStore } from 'learning-platform/identity';

const heads: Head[] = defaultCollections.map(({ id, data }) => ({ id, revision: data.revision }));
const pageSize = 100;

/** האוספים המוכנים נקראים מהקוד ואינם נשמרים במסד. אין לפרסם תחת הקידומת שלהם. */
export function withDefaults(content: ContentStore): ContentStore {
  return {
    ...content,
    async get(key, revision) {
      if (!isDefault(key.id)) return content.get(key, revision);
      const latest = heads.find(({ id }) => id === key.id);
      const data = latest && defaultEdition({ id: key.id, revision: revision ?? latest.revision });
      if (!data) return ok(null);
      const { revision: number, ...value } = data;
      const payload = { schemaVersion: 1, subject: 'default', receivedAt: 0, value };
      return ok({ revision: number, payload });
    },
    async publish(key, ...edition) {
      return isDefault(key.id) ? fail('forbidden') : content.publish(key, ...edition);
    }
  };
}

/**
 * מה שמופיע במכשיר התלמיד: הקצאות המורה ואחריהן האוספים המוכנים, בלי מה שהמורה הסתיר.
 * ההסתרה היא תצוגה בלבד. דיווח על תרגול שכבר ירד למכשיר עדיין מתקבל.
 */
export function deviceContent(content: ContentStore, identity: IdentityStore) {
  return async (scope: Scope, after = ''): Promise<Result<Head[]>> => {
    const stored = await identity.get('visibility', scope.learnerId);
    if (!stored.ok) return stored;
    const hidden = new Set(stored.value?.value.hidden);
    const visible = (rows: Head[]) => rows.filter(({ id }) => !hidden.has(id));
    const page: Head[] = [];
    let last = after;
    // הלקוח מזהה עמוד אחרון לפי גודלו, ולכן ממלאים את מקומם של אוספים מוסתרים.
    while (!isDefault(last) && page.length < pageSize) {
      const rows = await content.list(scope, last);
      if (!rows.ok) return rows;
      page.push(...visible(rows.value));
      if (rows.value.length < pageSize) {
        page.push(...visible(heads));
        break;
      }
      last = rows.value[pageSize - 1].id;
    }
    if (isDefault(last))
      page.push(...visible(heads.slice(1 + heads.findIndex((h) => h.id === last))));
    return ok(page.slice(0, pageSize));
  };
}

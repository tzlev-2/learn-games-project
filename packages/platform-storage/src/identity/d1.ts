import type { D1Database } from '@cloudflare/workers-types';
import { identitySql } from './sql';

/** מריצים מראש את identityMigrations. בקריאת הרשאות נדרש תמיד המסד הראשי. */
export function d1Identity(db: D1Database) {
  if (!db?.prepare) throw new Error('identity D1 binding');
  return identitySql(async (sql, args) => {
    const result = await db
      .prepare(sql)
      .bind(...args)
      .all();
    if (!result.success) throw new Error('identity D1');
    return result.results;
  });
}

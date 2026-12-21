import type { D1Database } from '@cloudflare/workers-types';
import { sqlStores } from './sql';

export function d1(db: D1Database) {
  return sqlStores(async (sql, args) => {
    const result = await db
      .prepare(sql)
      .bind(...args)
      .all();
    if (!result.success) throw new Error('D1');
    return result.results;
  });
}

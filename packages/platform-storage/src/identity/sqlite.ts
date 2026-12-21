import type { Database } from 'bun:sqlite';
import { identitySql } from './sql';
import { identityMigrations } from './migration';

/** החיבור בבעלות הקורא, כולל סגירתו. */
export function sqliteIdentity(db: Database) {
  db.run('PRAGMA busy_timeout=5000');
  for (const migration of identityMigrations) for (const sql of migration.statements) db.run(sql);
  return identitySql(async (sql, args) =>
    db.query<Record<string, unknown>, typeof args>(sql).all(...args)
  );
}

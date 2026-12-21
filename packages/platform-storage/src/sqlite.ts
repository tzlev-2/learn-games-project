import { Database } from 'bun:sqlite';
import { sqlStores } from './sql';
import { migrationV1, type Domain } from './migration';

export function sqlite(db: Database, domains: Domain[] = ['content', 'tracking']) {
  db.run('PRAGMA busy_timeout=5000');
  for (const domain of domains) db.run(migrationV1(domain));
  return sqlStores(async (sql, args) => db.query(sql).all(...args) as Record<string, unknown>[]);
}

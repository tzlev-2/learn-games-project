import postgres from 'postgres';
import { sqlStores } from './sql';
import { migrationV1, type Domain } from './migration';

export async function connectPostgres(url: string, domains: Domain[] = ['content', 'tracking']) {
  const db = postgres(url, { onnotice: () => {} });
  try {
    for (const domain of domains) await db.unsafe(migrationV1(domain));
    const stores = sqlStores(async (sql, args) => {
      let n = 0;
      return db.unsafe(
        sql.replaceAll('?', () => '$' + ++n),
        args
      );
    });
    return { stores, close: () => db.end() };
  } catch (error) {
    await db.end();
    throw error;
  }
}

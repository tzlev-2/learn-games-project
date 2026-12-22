import postgres from 'postgres';
import { identitySql } from './sql';
import { identityMigrations } from './migration';

/** מאגר עצמאי. כשל באתחול סוגר את החיבור ומכשיל את הקמת השרת. */
export async function connectPostgresIdentity(url: string) {
  if (!url || !/^postgres(ql)?:\/\//.test(url)) throw new Error('identity database URL');
  const db = postgres(url, { onnotice: () => {} });
  try {
    for (const migration of identityMigrations)
      for (const sql of migration.statements) await db.unsafe(sql);
    const store = identitySql(async (sql, args, learnerLock) => {
      let n = 0;
      const statement = sql.replaceAll('?', () => '$' + ++n);
      if (!learnerLock) return db.unsafe(statement, args);
      // הנעילה קודמת לפקודה עצמה כדי שתמונת הקריאה תכלול מחיקה שהושלמה בזמן ההמתנה.
      return db.begin('isolation level read committed', async (tx) => {
        await tx`SELECT pg_advisory_xact_lock(hashtextextended(${learnerLock}, 72451))`;
        return tx.unsafe(statement, args);
      });
    }, 'postgres');
    return { store, close: () => db.end() };
  } catch (error) {
    await db.end();
    throw error;
  }
}

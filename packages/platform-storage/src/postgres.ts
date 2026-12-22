import postgres from 'postgres';
import { sqlStores, type Command } from './sql';
import { migrations, type Domain } from './migration';

function parameters(sql: string) {
  let n = 0;
  return sql.replaceAll('?', () => '$' + ++n);
}

export async function connectPostgres(url: string, domains: Domain[] = ['content', 'tracking']) {
  const db = postgres(url, { onnotice: () => {} });
  try {
    await db.begin(async (tx) => {
      for (const domain of domains)
        for (const step of migrations(domain, 'postgres'))
          for (const sql of step.statements) await tx.unsafe(sql);
    });
    const stores = sqlStores(
      async (sql, args) => db.unsafe(parameters(sql), args),
      async (lock, commands, append) =>
        db.begin('isolation level read committed', async (tx) => {
          // לכל פקודה תמונת מצב חדשה אחרי ההמתנה. פרסומים מסתנכרנים לפי סביבה,
          // וכתיבה, השלמה וניקוי של מעקב לפי תלמיד, גם בין חיבורים שונים.
          await tx`SELECT pg_advisory_xact_lock(hashtextextended(${lock}, 0))`;
          const run = ({ sql, params }: Command) => tx.unsafe(parameters(sql), params);
          const results = [await run(commands[0])];
          if (append && !results[0].length) return results;
          for (const command of commands.slice(1)) {
            const rows = await run(command);
            if (append && rows.length !== 1) throw Error('tracking');
            results.push(rows);
          }
          return results;
        }),
      'postgres'
    );
    return { stores, close: () => db.end() };
  } catch (error) {
    await db.end();
    throw error;
  }
}

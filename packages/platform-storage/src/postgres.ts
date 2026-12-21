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
      async (commands) =>
        db.begin(async (tx) => {
          const run = ({ sql, params }: Command) => tx.unsafe(parameters(sql), params);
          if (!(await run(commands[0])).length) return false;
          for (const command of commands.slice(1)) {
            if ((await run(command)).length !== 1) throw Error('tracking');
          }
          return true;
        })
    );
    return { stores, close: () => db.end() };
  } catch (error) {
    await db.end();
    throw error;
  }
}

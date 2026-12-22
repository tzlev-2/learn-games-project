import { Database } from 'bun:sqlite';
import { sqlStores, type Command } from './sql';
import { migrations, type Domain } from './migration';

export function sqlite(db: Database, domains: Domain[] = ['content', 'tracking']) {
  db.run('PRAGMA busy_timeout=5000');
  db.transaction(() => {
    for (const domain of domains)
      for (const step of migrations(domain)) for (const sql of step.statements) db.run(sql);
  }).immediate();
  function run({ sql, params }: Command) {
    return db.query(sql).all(...params) as Record<string, unknown>[];
  }
  const commit = db.transaction((commands: Command[], append: boolean) => {
    const results = [run(commands[0])];
    if (append && !results[0].length) return results;
    for (const command of commands.slice(1)) {
      const rows = run(command);
      if (append && rows.length !== 1) throw Error('tracking');
      results.push(rows);
    }
    return results;
  });
  return sqlStores(
    async (sql, params) => run({ sql, params }),
    async (_, commands, append) => commit.immediate(commands, !!append)
  );
}

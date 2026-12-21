import { Database } from 'bun:sqlite';
import { type } from 'arktype';
import { Pool } from 'pg';
import { version1 } from './migrations/001-better-auth';

const storage = type({ kind: "'sqlite'", file: 'string > 0' }).or({
  kind: "'postgres'",
  url: /^postgres(ql)?:\/\/.+/
});
export type AuthStorage = typeof storage.infer;

const journal =
  'CREATE TABLE IF NOT EXISTS lg_auth_migrations (version integer PRIMARY KEY, library text NOT NULL)';
const history = 'SELECT version, library FROM lg_auth_migrations ORDER BY version';
const known = type([{ version: '1', library: "'1.7.31'" }]);

function migration(rows: unknown[], dialect: AuthStorage['kind']) {
  if (rows.length === 0) return version1(dialect);
  if (!known.allows(rows)) throw new Error('Unsupported auth migration history');
  return null;
}

function sqlite(file: string) {
  const database = new Database(file);
  const close = async () => database.close();
  try {
    database.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
    database
      .transaction(() => {
        database.exec(journal);
        const sql = migration(database.query(history).all(), 'sqlite');
        if (sql) database.exec(sql);
      })
      .immediate();
    return { database, close };
  } catch (error) {
    database.close();
    throw error;
  }
}

async function postgres(url: string) {
  const database = new Pool({ connectionString: url });
  const close = () => database.end();
  database.on('error', () => console.error('Auth database connection lost'));
  try {
    const client = await database.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT pg_advisory_xact_lock(hashtext('lg_auth_migrations'))");
      await client.query(journal);
      const sql = migration((await client.query(history)).rows, 'postgres');
      if (sql) await client.query(sql);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return { database, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/** פתיחת מאגר התחברות מתמיד ומיגרציה בלעדית בתוך עסקה. */
export async function connectAuth(config: AuthStorage) {
  if (!storage.allows(config)) throw new Error('Unsupported auth storage');
  if (config.kind === 'postgres') return postgres(config.url);
  if (!config.file.trim() || config.file === ':memory:' || config.file.startsWith('file:'))
    throw new Error('Auth requires a persistent SQLite file');
  return sqlite(config.file);
}

import { Database } from 'bun:sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { connectPostgres } from 'platform-storage/postgres';
import type { Domain } from 'platform-storage/migration';
import type { Stores } from 'learning-platform';

export type Cleanup = () => void | Promise<void>;

/** בוחרים לכל תחום ספק עצמאי, ומשתפים חיבור כאשר ההגדרה זהה. */
export async function localStores(
  env: Record<string, string | undefined>,
  close: Cleanup[]
): Promise<Stores> {
  const fallback = env.LG_DB ?? 'sqlite';
  const contentDb = env.LG_CONTENT_DB ?? fallback;
  const trackingDb = env.LG_TRACKING_DB ?? fallback;
  async function connect(backend: string, domains: Domain[]): Promise<Stores> {
    if (backend === 'sqlite') {
      const db = new Database(env.LG_SQLITE_FILE ?? './learning.sqlite');
      close.push(() => db.close());
      return sqlite(db, domains);
    }
    if (backend === 'postgres' && env.LG_DATABASE_URL) {
      const pool = await connectPostgres(env.LG_DATABASE_URL, domains);
      close.push(pool.close);
      return pool.stores;
    }
    throw new Error('LG_DB / LG_DATABASE_URL');
  }
  if (contentDb === trackingDb) return connect(contentDb, ['content', 'tracking']);
  const { content } = await connect(contentDb, ['content']);
  const { tracking } = await connect(trackingDb, ['tracking']);
  return { content, tracking };
}

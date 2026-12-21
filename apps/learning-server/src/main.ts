import { Database } from 'bun:sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { connectPostgres } from 'platform-storage/postgres';
import type { Domain } from 'platform-storage/migration';
import type { Stores } from 'learning-platform';
import { configuredAccess } from './access';
import { createApi } from './api';

const authenticate = configuredAccess(process.env.LG_ACCESS);
const fallback = process.env.LG_DB ?? 'sqlite';
const contentDb = process.env.LG_CONTENT_DB ?? fallback;
const trackingDb = process.env.LG_TRACKING_DB ?? fallback;
const close: (() => void | Promise<void>)[] = [];

async function connect(backend: string, domains: Domain[]): Promise<Stores> {
  if (backend === 'sqlite') {
    const db = new Database(process.env.LG_SQLITE_FILE ?? './learning.sqlite');
    close.push(() => db.close());
    return sqlite(db, domains);
  }
  if (backend === 'postgres' && process.env.LG_DATABASE_URL) {
    const pool = await connectPostgres(process.env.LG_DATABASE_URL, domains);
    close.push(pool.close);
    return pool.stores;
  }
  throw new Error('LG_DB / LG_DATABASE_URL');
}
async function start() {
  const both = contentDb === trackingDb;
  const { content, tracking } = await connect(
    contentDb,
    both ? ['content', 'tracking'] : ['content']
  );
  const app = createApi({
    authenticate,
    content,
    tracking: both ? tracking : (await connect(trackingDb, ['tracking'])).tracking
  });
  return Bun.serve({
    hostname: '127.0.0.1',
    port: Number(process.env.PORT ?? 3100),
    fetch: app.fetch
  });
}
const cleanup = () => Promise.all(close.splice(0).map((fn) => fn()));
const server = await start().catch(async (error) => {
  await cleanup();
  throw error;
});
console.log(server.url.href);
async function shutdown() {
  await server.stop();
  await cleanup();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

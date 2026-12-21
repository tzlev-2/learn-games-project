import { test, expect } from 'bun:test';
import { Database } from 'bun:sqlite';
import { memory } from 'platform-storage/memory';
import { sqlite } from 'platform-storage/sqlite';
import { connectPostgres } from 'platform-storage/postgres';
import { createApi } from '../src/api';
import { configuredAccess } from '../src/access';
import { contract, access } from './contract';

const authenticate = configuredAccess(access);
test('rejects empty or incomplete credentials', () => {
  expect(() => configuredAccess('[]')).toThrow();
  expect(() => configuredAccess('[{"token":"x"}]')).toThrow();
});
test('memory', async () => {
  const api = createApi({ ...memory(), authenticate });
  await contract(async (req) => api.fetch(req));
});
test('SQLite over a local socket', async () => {
  const db = new Database(':memory:');
  const app = createApi({ ...sqlite(db), authenticate });
  const server = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: app.fetch });
  try {
    await contract((req) => {
      const { pathname, search } = new URL(req.url);
      return fetch(new Request(new URL(pathname + search, server.url), req));
    });
  } finally {
    await server.stop(true);
    db.close();
  }
});
test('content in memory, tracking in SQLite', async () => {
  const db = new Database(':memory:');
  try {
    const api = createApi({
      content: memory().content,
      tracking: sqlite(db, ['tracking']).tracking,
      authenticate
    });
    await contract(async (req) => api.fetch(req));
  } finally {
    db.close();
  }
});
test.skipIf(!process.env.LG_TEST_POSTGRES)('PostgreSQL', async () => {
  const db = await connectPostgres(process.env.LG_TEST_POSTGRES!);
  try {
    const api = createApi({ ...db.stores, authenticate });
    await contract(async (req) => api.fetch(req));
  } finally {
    await db.close();
  }
});

import { localStores, type Cleanup } from './local-stores';
import { configuredAccess } from './access';
import { createApi } from './api';

// כניסה ישנה לבדיקות תאימות מקומיות בלבד.
if (process.env.NODE_ENV === 'production' || process.env.LG_LOCAL_DEMO !== '1')
  throw Error('LG_LOCAL_DEMO=1 is required outside production');
const authenticate = configuredAccess(process.env.LG_ACCESS);
const close: Cleanup[] = [];
async function start() {
  const app = createApi({ authenticate, ...(await localStores(process.env, close)) });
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

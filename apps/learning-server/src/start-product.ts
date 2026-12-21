import { createGoogleAuth, type AuthStorage } from './auth';
import { connectLocalProduct } from './local-product';
import { serveLocal } from './local-runtime';

const env = process.env;
function loginStorage(): AuthStorage {
  const kind = env.LG_AUTH_DB ?? 'sqlite';
  if (kind === 'sqlite') return { kind, file: env.LG_AUTH_SQLITE_FILE ?? './login.sqlite' };
  if (kind === 'postgres' && env.LG_AUTH_DATABASE_URL)
    return { kind, url: env.LG_AUTH_DATABASE_URL };
  throw Error('LG_AUTH_DB / LG_AUTH_DATABASE_URL');
}

function port(value: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw Error('LG_TEACHER_PORT / LG_GAME_PORT');
  return n;
}

async function start() {
  if (env.LG_ACCESS !== undefined || env.LG_LOCAL_DEMO !== undefined)
    throw Error('Demo configuration is not accepted');
  const server = await serveLocal({
    teacherPort: port(env.LG_TEACHER_PORT ?? '3100'),
    gamePort: port(env.LG_GAME_PORT ?? '3101'),
    async connect(origin, close) {
      const auth = await createGoogleAuth({
        origin,
        storage: loginStorage(),
        secret: env.BETTER_AUTH_SECRET ?? '',
        clientId: env.GOOGLE_CLIENT_ID ?? '',
        clientSecret: env.GOOGLE_CLIENT_SECRET ?? ''
      });
      return connectLocalProduct(env, close, auth);
    }
  });
  console.log(server.teacherOrigin, server.gameOrigin);
  process.once('SIGINT', server.shutdown);
  process.once('SIGTERM', server.shutdown);
}
await start().catch((error: unknown) => {
  // אין להדפיס פרטי חיבור או מחסנית שגיאה מהספק.
  const reason =
    error instanceof Error &&
    /^(LG_[A-Z_]+( \/ LG_[A-Z_]+)?|Demo configuration is not accepted|Invalid teacher origin|Missing Google OAuth credentials|Invalid Better Auth secret)$/.test(
      error.message
    )
      ? error.message
      : 'Check local builds, login configuration and storage';
  console.error('Learning server startup failed. ' + reason);
  process.exitCode = 1;
});

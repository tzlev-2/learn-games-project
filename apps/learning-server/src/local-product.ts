import { Database } from 'bun:sqlite';
import { deviceLifetime, lifetimeSetting } from './identity/lifetime';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { connectPostgresIdentity } from 'platform-storage/identity/postgres';
import { localMediaStore } from './media/local';
import { createProduct } from './product';
import { localStores, type Cleanup } from './local-stores';
import type { TeacherAuth } from './auth';

type Env = Record<string, string | undefined>;

async function localIdentity(env: Env, close: Cleanup[]) {
  const selected = env.LG_IDENTITY_DB ?? env.LG_DB ?? 'sqlite';
  if (selected === 'sqlite') {
    const db = new Database(env.LG_IDENTITY_SQLITE_FILE ?? './identity.sqlite');
    close.push(() => db.close());
    return sqliteIdentity(db);
  }
  if (selected === 'postgres') {
    const url = env.LG_IDENTITY_DATABASE_URL ?? env.LG_DATABASE_URL;
    if (url) {
      const db = await connectPostgresIdentity(url);
      close.push(db.close);
      return db.store;
    }
  }
  throw Error('LG_IDENTITY_DB / LG_IDENTITY_DATABASE_URL');
}

/** בחירת הספקים בתהליך המקומי. ל־R2 ול־D1 נדרשים bindings של Worker. */
export async function connectLocalProduct(env: Env, close: Cleanup[], auth: TeacherAuth) {
  close.push(auth.close);
  const duration = env.LG_DEVICE_LIFETIME_MS;
  if (!lifetimeSetting.allows(duration)) throw Error('LG_DEVICE_LIFETIME_MS');
  if ((env.LG_MEDIA_STORE ?? 'local') !== 'local' || env.LG_MEDIA_DIR?.trim() === '')
    throw Error('LG_MEDIA_STORE / LG_MEDIA_DIR');
  const stores = await localStores(env, close);
  const identity = await localIdentity(env, close);
  const media = localMediaStore(env.LG_MEDIA_DIR ?? './.localappdata/private-media');
  const app = createProduct({
    ...stores,
    identity,
    media,
    identify: auth.identify,
    deviceLifetimeMs: deviceLifetime(duration)
  });
  return { api: app.fetch, auth: auth.handle };
}

import { Hono } from 'hono';
import type { IdentityStore } from 'learning-platform/identity';
import { memory } from 'platform-storage/memory';
import { createApi } from '../../src/api';
import { createIdentityApi } from '../../src/identity';

export const start = 1_800_000_000_000;
export const deviceLifetimeMs = 3_600_000;

export function fixture(
  store: IdentityStore,
  now: () => number,
  lifetime: number | null = deviceLifetimeMs
) {
  const identity = createIdentityApi({
    store,
    now,
    deviceLifetimeMs: lifetime,
    async identify(request) {
      const match = /^user=([a-z0-9-]+)$/.exec(request.headers.get('cookie') ?? '');
      if (!match) return null;
      const subject = match[1];
      return { subject, email: subject + '@example.test' };
    }
  });
  const app = new Hono();
  app.route('/', identity.app);
  app.route('/', createApi({ ...memory(), now, authenticate: identity.authenticate }));
  return { app, authenticate: identity.authenticate };
}

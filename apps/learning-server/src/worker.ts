import './worker-config';
import type { D1Database } from '@cloudflare/workers-types';
import { d1 } from 'platform-storage/d1';
import { configuredAccess } from './access';
import { createApi } from './api';

interface Env {
  DB: D1Database;
  TRACKING_DB?: D1Database;
  LG_ACCESS: string;
  LG_LOCAL_DEMO?: string;
}
export default {
  async fetch(request: Request, env: Env) {
    try {
      const origin = new URL(request.url);
      if (
        env.LG_LOCAL_DEMO !== '1' ||
        origin.protocol !== 'http:' ||
        !['localhost', '127.0.0.1'].includes(origin.hostname)
      )
        return Response.json({ ok: false, reason: 'configuration' }, { status: 503 });
      const api = createApi({
        content: d1(env.DB).content,
        tracking: d1(env.TRACKING_DB ?? env.DB).tracking,
        authenticate: configuredAccess(env.LG_ACCESS)
      });
      return await api.fetch(request);
    } catch {
      return Response.json({ ok: false, reason: 'configuration' }, { status: 503 });
    }
  }
};

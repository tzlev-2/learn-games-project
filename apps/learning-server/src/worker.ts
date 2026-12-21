import './worker-config';
import type { D1Database } from '@cloudflare/workers-types';
import { d1 } from 'platform-storage/d1';
import { configuredAccess } from './access';
import { createApi } from './api';

interface Env {
  DB: D1Database;
  TRACKING_DB?: D1Database;
  LG_ACCESS: string;
}
export default {
  async fetch(request: Request, env: Env) {
    try {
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

import '../../src/worker-config';
import type { D1Database } from '@cloudflare/workers-types';
import { d1Identity } from 'platform-storage/identity/d1';
import { fixture, start } from './fixture';

// מתאם בדיקות מבודד. התוכן והמעקב בזיכרון, מאגר הזהויות בלבד ב־D1.
let api: ReturnType<typeof fixture> | undefined;
export default {
  async fetch(request: Request, env: { IDENTITY_DB: D1Database }) {
    api ??= fixture(d1Identity(env.IDENTITY_DB), () => start);
    return api.app.fetch(request);
  }
};

import '../src/worker-config';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { d1 } from 'platform-storage/d1';
import { d1Identity } from 'platform-storage/identity/d1';
import { r2MediaStore } from '../src/media';
import { createProduct } from '../src/product';

// ספק המורה סינתטי ומוגבל ל־Miniflare. כל מסדי התחומים והקבצים מופעלים בפועל.
interface Bindings {
  IDENTITY: D1Database;
  CONTENT: D1Database;
  TRACKING: D1Database;
  MEDIA: R2Bucket;
}

export default {
  fetch(request: Request, env: Bindings) {
    if (new URL(request.url).origin !== 'http://localhost')
      return new Response(null, { status: 403 });
    return createProduct({
      identity: d1Identity(env.IDENTITY),
      content: d1(env.CONTENT).content,
      tracking: d1(env.TRACKING).tracking,
      media: r2MediaStore(env.MEDIA),
      deviceLifetimeMs: 3600000,
      async identify(req) {
        const subject = /^user=([a-z0-9-]+)$/.exec(req.headers.get('cookie') ?? '')?.[1];
        return subject ? { subject, email: subject + '@example.test' } : null;
      }
    }).fetch(request);
  }
};

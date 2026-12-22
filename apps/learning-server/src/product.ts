import { Hono } from 'hono';
import type { Stores } from 'learning-platform';
import { createApi } from './api';
import { acceptsDeviceBatch } from './device-activity';
import { services } from './service';
import { createIdentityApi } from './identity';
import { createMediaApi, type MediaStore } from './media';
import { createPrivacyApi } from './privacy';
import { deviceTracking, guardMedia } from './privacy/service';

type IdentityOptions = Parameters<typeof createIdentityApi>[0];

export interface ProductOptions extends Stores {
  identity: IdentityOptions['store'];
  media: MediaStore;
  identify: IdentityOptions['identify'];
  deviceLifetimeMs: number | null;
  now?: () => number;
}

/** הרכבת השירותים לפי סדר הנתיבים. שער הכניסה של הליבה חל רק אחרי נתיבי הצימוד והמדיה. */
export function createProduct(options: ProductOptions) {
  const { content, tracking, identify, deviceLifetimeMs, now = Date.now } = options;
  const identity = createIdentityApi({ store: options.identity, identify, deviceLifetimeMs, now });
  const { authenticate } = identity;
  const assets = createMediaApi({
    store: options.media,
    available: guardMedia(options),
    authenticate,
    now,
    readContent: services({ content, tracking, now }).read
  });
  const core = createApi({
    content,
    tracking: deviceTracking(tracking),
    now,
    authenticate,
    media: assets.mediaPolicy,
    includeReport: true,
    acceptsBatch: acceptsDeviceBatch
  });
  const app = new Hono();
  app.onError((_error, c) => c.json({ ok: false, reason: 'storage' }, 503));
  app.route('/', createPrivacyApi({ ...options, now }));
  app.route('/', identity.app);
  app.route('/', assets.app);
  app.route('/', core);
  return app;
}

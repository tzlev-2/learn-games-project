import '../worker-config';
import { deviceLifetime, lifetimeSetting } from '../identity/lifetime';
import type { D1Database, R2Bucket } from '@cloudflare/workers-types';
import { d1 } from 'platform-storage/d1';
import { d1Identity } from 'platform-storage/identity/d1';
import { r2MediaStore } from '../media';
import { gameLink, letterAsset, letterBase } from '../game-routes';
import { browserEndpoint } from '../browser';
import { createProduct } from '../product';
import { accessIdentity } from './access';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  IDENTITY: D1Database;
  CONTENT: D1Database;
  TRACKING: D1Database;
  MEDIA: R2Bucket;
  ACCESS_ISSUER: string;
  ACCESS_AUD: string;
  TEACHER_ORIGIN: string;
  GAME_ORIGIN: string;
  DEVICE_LIFETIME_MS: string;
  GAME_SITE?: string;
  PAIRING_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const noStore = {
  'cache-control': 'private, no-store',
  'referrer-policy': 'no-referrer'
};
const missing = () => new Response(null, { status: 404, headers: noStore });

// שני מקורות בדפדפן, עם תיקיות נכסים מופרדות. ה־Worker מנתב גם בקשות לנכסים קיימים.
async function asset(request: Request, env: Env, site: 'teacher' | 'game') {
  const url = new URL(request.url);
  const path = url.pathname;
  if (site === 'game' && (path === '/admin/settings' || path === '/admin/settings/'))
    return redirect('/settings' + url.search);
  if (site === 'game' && path === letterBase) return redirect(letterBase + '/');
  const file = site === 'game' ? letterAsset(path) : undefined;
  const entry =
    file === 'index.html' ||
    path === '/' ||
    (site === 'game' && /^\/(?:select|game|settings|admin)(?:\/|$)/.test(path));
  if (
    !file &&
    !entry &&
    !/^\/_app\/[a-zA-Z0-9_.\/-]+$/.test(path) &&
    !(site === 'teacher' && path === '/mark.svg') &&
    !(site === 'game' && (path === '/service-worker.js' || path === '/robots.txt'))
  )
    return missing();
  url.pathname = file ? '/letters/' + file : '/' + site + (entry ? '/index.html' : path);
  const result = await env.ASSETS.fetch(new Request(url, { method: request.method }));
  const headers = new Headers(result.headers);
  headers.set('referrer-policy', 'no-referrer');
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-robots-tag', 'noindex, nofollow');
  headers.set(
    'cache-control',
    (file ? file.startsWith('_app/immutable/') : path.startsWith('/_app/immutable/')) && result.ok
      ? 'public, max-age=31536000, immutable'
      : 'no-cache'
  );
  if (entry)
    headers.set(
      'content-security-policy',
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
    );
  return new Response(result.body, { status: result.status, headers });
}

function redirect(location: string) {
  return new Response(null, { status: 303, headers: { ...noStore, location } });
}

function endpoints(env: Env) {
  const teacher = env.TEACHER_ORIGIN;
  const game = env.GAME_ORIGIN;
  const site = env.GAME_SITE === 'portal' ? 'portal' : 'worker';
  if (!lifetimeSetting.allows(env.DEVICE_LIFETIME_MS) || teacher === game)
    throw Error('Invalid deployment');
  const identify = accessIdentity(env.ACCESS_ISSUER, env.ACCESS_AUD);
  const product = createProduct({
    identity: d1Identity(env.IDENTITY),
    content: d1(env.CONTENT).content,
    tracking: d1(env.TRACKING).tracking,
    media: r2MediaStore(env.MEDIA),
    deviceLifetimeMs: deviceLifetime(env.DEVICE_LIFETIME_MS),
    identify
  });
  const auth = (req: Request) => {
    if (req.method !== 'POST') return missing();
    switch (new URL(req.url).pathname) {
      case '/api/auth/sign-in/social':
        return Response.json({ url: teacher + '/v1/login' });
      case '/api/auth/sign-out':
        return Response.json({
          success: true,
          logoutPath: '/cdn-cgi/access/logout'
        });
      default:
        return missing();
    }
  };
  const handlers = { api: product.fetch, auth };
  const staff = browserEndpoint('teacher', teacher, {
    ...handlers,
    frontend: (req) => asset(req, env, 'teacher')
  });
  const device = browserEndpoint('game', game, {
    ...handlers,
    // הפורטל מעביר לכאן רק בקשות נתונים. דפי המשחקים מוגשים ממנו.
    frontend: (req) => (site === 'portal' ? missing() : asset(req, env, 'game'))
  });
  return async (request: Request) => {
    const { origin, pathname } = new URL(request.url);
    if (origin === game) {
      if (request.method === 'POST' && pathname === '/v1/pairings' && env.PAIRING_LIMIT) {
        const key = request.headers.get('cf-connecting-ip') ?? 'unknown';
        if (!(await env.PAIRING_LIMIT.limit({ key })).success)
          return Response.json(
            { ok: false, reason: 'rate_limited' },
            { status: 429, headers: noStore }
          );
      }
      return device(request);
    }
    if (origin !== teacher) return missing();
    // חזרה בניווט מלא אחרי Google. הבקשות לנתונים מאומתות בנפרד בכל קריאה.
    if (request.method === 'GET' && pathname === '/v1/login')
      return redirect(
        teacher + ((await identify(request)) ? '/' : '/?error=authentication_failed')
      );
    const target = gameLink(pathname, site);
    if (request.method === 'GET' && target) return redirect(game + target);
    return staff(request);
  };
}

let bound: { env: Env; handle: ReturnType<typeof endpoints> } | undefined;
export default {
  async fetch(request: Request, env: Env) {
    try {
      if (!bound || bound.env !== env) bound = { env, handle: endpoints(env) };
      return await bound.handle(request);
    } catch {
      return Response.json({ ok: false, reason: 'unavailable' }, { status: 503, headers: noStore });
    }
  }
};

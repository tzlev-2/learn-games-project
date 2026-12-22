import { existsSync } from 'node:fs';
import { gameLink, letterAsset, letterBase } from './game-routes';
import { join } from 'node:path';
import type { BrowserHandler } from './browser';

// רק קבצים שנבנו מראש בתוך תיקיות הלקוח. אין גישה לתיקיית השרת או למסד.
function staticSite(directory: string, fallback: BrowserHandler): BrowserHandler {
  const files = new Set(new Bun.Glob('**/*').scanSync({ cwd: directory, onlyFiles: true }));
  if (!files.size) throw Error('Missing client build: ' + directory);
  return (req) => {
    const path = new URL(req.url).pathname.slice(1) || 'index.html';
    if (!files.has(path)) return fallback(req);
    return new Response(Bun.file(join(directory, path)), {
      headers: { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }
    });
  };
}

export function teacherSite(gameOrigin?: string) {
  const root = join(import.meta.dir, '../../teacher-dashboard/build');
  return staticSite(root, (req) => {
    const target = gameLink(new URL(req.url).pathname);
    return target && gameOrigin
      ? Response.redirect(gameOrigin + target, 303)
      : new Response(null, { status: 404 });
  });
}

/** טעינת הבנייה המקומית של המשחק כמו בתצוגה המקדימה של SvelteKit, ללא משתני השרת. */
async function wordysSite(): Promise<BrowserHandler> {
  const root = join(import.meta.dir, '../../wordys-game/.svelte-kit/output');
  const { Server } = await import(join(root, 'server/index.js'));
  const { manifest } = await import(join(root, 'server/manifest.js'));
  const site = new Server(manifest);
  await site.init({ env: {} });
  return staticSite(join(root, 'client'), (req) =>
    site.respond(new Request(req.url, { method: req.method }), {
      getClientAddress: () => '127.0.0.1'
    })
  );
}

export async function gameSite(): Promise<BrowserHandler> {
  const wordys = await wordysSite();
  const root = join(import.meta.dir, '../../find-letter-game/build');
  const missing = () => new Response(null, { status: 404 });
  // הרצה של Wordys לבדו אפשרית גם בלי בניית האותיות.
  const letters = existsSync(join(root, 'index.html')) ? staticSite(root, missing) : missing;
  return (req) => {
    const url = new URL(req.url);
    if (url.pathname === letterBase) return Response.redirect(url.origin + letterBase + '/', 303);
    if (!url.pathname.startsWith(letterBase + '/')) return wordys(req);
    const file = letterAsset(url.pathname);
    if (!file) return missing();
    url.pathname = '/' + file;
    return letters(new Request(url, { method: req.method }));
  };
}

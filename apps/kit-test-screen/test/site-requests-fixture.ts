import type { Plugin } from 'vite';

/** שרת HTTP מקומי לבדיקת טעינות iframe אמיתיות, ללא תלות באתר חיצוני. */
export function siteRequestsFixture(): Plugin {
  const visits = new Map<string, string[]>();
  return {
    name: 'site-requests-fixture',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
        const match = /^\/__qa_site\/([\w-]+)\/(a|b|global|requests)$/.exec(pathname);
        if (!match) { next(); return; }
        const [, owner, site] = match;
        response.setHeader('Cache-Control', 'no-store');
        if (site === 'requests') {
          if (request.method === 'DELETE') visits.delete(owner);
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(visits.get(owner) ?? []));
          return;
        }
        visits.set(owner, [...(visits.get(owner) ?? []), site]);
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(`<!doctype html><html><head><title>Site ${site}</title></head><body>Site ${site}</body></html>`);
      });
    },
  };
}

import { strict as assert } from 'node:assert';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createTestAuth, teachers } from './provider';

// בדיקה עצמאית של הזרימה בדפדפן מבודד, בלי חשבון חי או ממשק מורה.
const dir = mkdtempSync(join(tmpdir(), 'lg-auth-browser-'));
let auth: Awaited<ReturnType<typeof createTestAuth>> | undefined;
const app = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    if (!auth) return new Response(null, { status: 503 });
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/auth/')) return auth.handle(request);
    if (path === '/v1/me') return Response.json(await auth.identify(request));
    return new Response('<!doctype html><title>Login</title>', {
      headers: { 'Content-Type': 'text/html' }
    });
  }
});
try {
  const origin = 'http://localhost:' + app.port;
  auth = await createTestAuth({
    origin,
    storage: { kind: 'sqlite', file: join(dir, 'browser.test.sqlite') }
  });
  const browser = await chromium.launch({ executablePath: process.env.LG_TEST_CHROMIUM });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(origin);
    const post = (path: string, body: object) =>
      page.evaluate(
        async ({ path, body }) => {
          const result = await fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          if (!result.ok) throw new Error('HTTP ' + result.status);
          return result.json();
        },
        { path, body }
      );
    const identify = () => page.evaluate(async () => (await fetch('/v1/me')).json());
    for (const account of ['deny', 'owner', 'viewer', 'stranger'] as const) {
      const { url } = await post('/api/auth/sign-in/social', {
        provider: 'google',
        callbackURL: origin + '/'
      });
      assert.equal(new URL(url).origin, auth.providerOrigin);
      await page.goto(url);
      await page.locator(`button[value="${account}"]`).click();
      if (account === 'deny') {
        await page.waitForURL(origin + '/?error=authentication_failed');
        assert.equal(await identify(), null);
      } else {
        await page.waitForURL(origin + '/');
        assert.equal((await identify())?.email, teachers[account].email);
        assert.equal(await page.evaluate(() => document.cookie), '');
        await page.reload();
        assert.equal((await identify())?.email, teachers[account].email);
        await post('/api/auth/sign-out', {});
        assert.equal(await identify(), null);
      }
      console.log(account, 'ok');
    }
  } finally {
    await browser.close();
  }
} finally {
  await app.stop(true);
  await auth?.close();
  rmSync(dir, { recursive: true });
}

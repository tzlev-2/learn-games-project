import { chromium, type BrowserContext, type Page } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { BrowserHandler } from '../src/browser';

export const words = [
  { id: 'water', text: 'מים', vocalized: 'מַיִם' },
  { id: 'apple', text: 'תפוח', vocalized: 'תַּפּוּחַ' },
  { id: 'milk', text: 'חלב', vocalized: 'חָלָב' }
];

// נכסי התרגול הקיימים של Wordys. אין פרטים על תלמיד בבקשות החיצוניות.
export async function examples() {
  const base = 'https://static.tzlev.ovh/apps/learn-games/wordys-game/';
  async function asset(path: string) {
    const result = await fetch(base + path, {
      redirect: 'error',
      signal: AbortSignal.timeout(20000)
    });
    assert.equal(result.status, 200);
    return Buffer.from(await result.arrayBuffer());
  }
  return Promise.all(
    words.map(async (word) => {
      const image = await asset('cards/' + word.id + '.png');
      const sound = await asset('audio/' + word.id + '.wav?v=danit-2');
      // שלושת קובצי המקור הם JPEG למרות סיומת הכתובת.
      assert.equal(image.readUInt16BE(), 0xffd8);
      assert.equal(sound.toString('ascii', 0, 4), 'RIFF');
      return {
        ...word,
        image: { name: word.id + '.jpg', mimeType: 'image/jpeg', buffer: image },
        audio: { name: word.id + '.wav', mimeType: 'audio/wav', buffer: sound }
      };
    })
  );
}

/** מחליף את מקור התמונות וההקלטות הציבורי, כדי שהבדיקה לא תוריד בכל ריצה את כולן. */
export async function publicMedia(
  context: BrowserContext,
  files: Awaited<ReturnType<typeof examples>>
) {
  const [{ image, audio }] = files;
  await context.route('https://static.tzlev.ovh/**', (route) => {
    const { pathname } = new URL(route.request().url());
    const file = pathname.includes('/cards/') ? image : pathname.endsWith('.wav') ? audio : null;
    return file
      ? route.fulfill({
          body: file.buffer,
          contentType: file.mimeType,
          headers: { 'access-control-allow-origin': '*' }
        })
      : route.abort();
  });
}

export async function profile(root: string, role: 'teacher' | 'tablet', offline = false) {
  const path = join(root, role);
  await mkdir(path, { recursive: true });
  const context = await chromium.launchPersistentContext(path, {
    executablePath: process.env.LG_CHROMIUM,
    headless: true,
    offline,
    viewport: role === 'teacher' ? { width: 1366, height: 768 } : { width: 1024, height: 768 },
    hasTouch: role === 'tablet',
    args: [
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1, EXCLUDE static.tzlev.ovh'
    ]
  });
  const errors: string[] = [];
  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(15000);
  page.on('pageerror', (err) => errors.push(err.name));
  return { context, page, errors };
}

export async function checkLayout(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const size = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    rtl: getComputedStyle(document.body).direction
  }));
  assert.equal(size.rtl, 'rtl');
  assert.ok(size.scroll <= size.width, name + ' overflow');
  if (process.env.LG_SCREENSHOTS)
    await page.screenshot({
      path: join(process.env.LG_SCREENSHOTS, name + '.png'),
      fullPage: true
    });
}

// המדמה בולע רק את האישור, אחרי שהשירות האמיתי השלים כתיבה. שומר מונים בלבד.
export function lostReceipt() {
  let drop = false;
  let accepted = 0;
  let duplicates = 0;
  let dropped = 0;
  let blocked = false;
  function wrap(api: BrowserHandler): BrowserHandler {
    return async (request) => {
      const delivery =
        request.method === 'POST' && new URL(request.url).pathname.endsWith('/events');
      if (delivery && blocked) return new Response(null, { status: 503 });
      const result = await api(request);
      if (delivery && result.ok) {
        const { value } = (await result.clone().json()) as {
          value: { accepted: number; duplicates: number };
        };
        accepted += value.accepted;
        duplicates += value.duplicates;
        if (drop && value.accepted) {
          drop = false;
          blocked = true;
          dropped = value.accepted;
          return new Response(null, { status: 503 });
        }
      }
      return result;
    };
  }
  return {
    wrap,
    arm: () => {
      drop = true;
    },
    release: () => {
      blocked = false;
    },
    /** החיווי "אין חיבור" מוצג גם לפני השליחה, ולכן ממתינים לאובדן האישור עצמו. */
    async lost() {
      const deadline = Date.now() + 15000;
      while (!dropped) {
        assert.ok(Date.now() < deadline, 'nothing was delivered');
        await Bun.sleep(50);
      }
    },
    stats: () => ({ accepted, duplicates, dropped })
  };
}

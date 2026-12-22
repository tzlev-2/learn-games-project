import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type BrowserContext } from "playwright";
import { offline as t } from "../src/lib/components/language";
import { assessmentText, language } from "../src/lib/services/language";

declare global {
  interface Window {
    played: string[];
  }
}

const path = "/find-letter/";
const root = join(import.meta.dir, "../build");
const profile = await mkdtemp(join(tmpdir(), "find-letter-offline-"));
const server = Bun.serve({
  hostname: "127.0.0.1",
  port: 0,
  fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === "/")
      return new Response("<!doctype html>", { headers: { "content-type": "text/html" } });
    if (pathname === "/service-worker.js") {
      // עובד אחר שכבר שולט בשורש המקור. בדיקת המשחק חייבת להתייחס לעובד בתחום שלה.
      return new Response('self.addEventListener("activate", e => e.waitUntil(self.clients.claim()))', {
        headers: { "content-type": "text/javascript" },
      });
    }
    if (!pathname.startsWith(path)) return new Response(null, { status: 404 });
    const asset = pathname.slice(path.length);
    const entry = /^(?:|settings|play|assessment)$/.test(asset);
    return new Response(Bun.file(join(root, entry ? "index.html" : asset)));
  },
});
const home = new URL(path, server.url).href;
const errors: string[] = [];
let context: BrowserContext | undefined;

async function launch(offline: boolean) {
  context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.LG_CHROMIUM,
    headless: true,
    hasTouch: true,
    viewport: { width: 1024, height: 768 },
    offline,
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.setDefaultTimeout(15000);
  page.on("pageerror", (err) => errors.push(err.message));
  return page;
}

try {
  const page = await launch(false);
  await page.goto(server.url.href);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/service-worker.js");
    await navigator.serviceWorker.ready;
    await caches.open("wordys-shell-test");
    localStorage.setItem(
      "find-letter-game-settings",
      JSON.stringify({
        schemaVersion: 6,
        gridSize: "2x3",
        cooldownMs: 200,
        boosterEnabled: false,
        contentProviderId: "hebrew-letters",
        contentSelections: { "hebrew-letters": { letters: ["ba", "ga"], vowels: ["none", "patah"] } },
      }),
    );
  });
  await page.goto(home + "settings");
  const panel = page.getByRole("region", { name: t.title });
  const prepare = panel.getByRole("button", { name: t.prepare });
  const check = panel.getByRole("button", { name: t.check });
  await panel.getByText(t.partial).waitFor();
  await page.route("**/shared/tts/find-letter/B.mp3", (route) => route.abort(), { times: 1 });
  await prepare.click();
  await panel.getByText(t.recordings(3, 4)).waitFor();
  await panel.getByText(t.partial).waitFor();
  await prepare.click();
  await panel.getByText(t.ready).waitFor();
  await panel.getByText(t.recordings(4, 4)).waitFor();
  assert.equal(
    await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
    home + "service-worker.js",
  );
  assert.equal(await page.evaluate(() => document.documentElement.dir), "rtl");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await panel.evaluate((element) => element.scrollWidth <= element.clientWidth));

  // שינוי בבחירה מבטל את החיווי. החזרתה לא דורשת הורדה נוספת.
  const aleph = page.locator('[data-axis-id="letters"] [data-item-id="a"]');
  await aleph.click();
  await panel.getByText(t.unmapped, { exact: false }).waitFor();
  await aleph.click();
  await panel.getByText(t.ready).waitFor();
  await page.evaluate(async () => {
    const names = await caches.keys();
    const audio = await caches.open(names.find((key) => key.includes(":audio:"))!);
    const items = await audio.keys();
    if (items.length !== 6) throw Error("Unexpected audio files");
    await audio.put(items[0], new Response("broken", { headers: { "content-type": "audio/mpeg" } }));
  });
  await check.click();
  await panel.getByText(t.partial).waitFor();
  await prepare.click();
  await panel.getByText(t.ready).waitFor();
  await page.evaluate(async () => {
    const names = await caches.keys();
    const shell = await caches.open(names.find((key) => key.includes(":shell:"))!);
    await shell.delete("/find-letter/icon-192.png");
  });
  await check.click();
  await panel.getByText(t.shell.missing).waitFor();
  await prepare.click();
  await panel.getByText(t.ready).waitFor();
  const keys = await page.evaluate(async () => {
    const names = await caches.keys();
    const shell = await caches.open(names.find((key) => key.includes(":shell:"))!);
    return { names, files: (await shell.keys()).map((key) => key.url) };
  });
  assert.ok(keys.names.includes("wordys-shell-test"));
  assert.ok(keys.files.includes(home) && keys.files.every((file) => file.startsWith(home)));
  await context?.close();
  await server.stop(true);

  // הפעלה מתהליך דפדפן חדש עם אותו פרופיל וכשהשרת כבר סגור.
  const cold = await launch(true);
  await cold.goto(home);
  assert.equal(cold.url(), home);
  await cold.evaluate(() => {
    window.played = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = async function () {
      this.addEventListener(
        "timeupdate",
        () => {
          if (this.currentTime > 0) window.played.push(this.src);
        },
        { once: true },
      );
      await play.call(this);
    };
  });
  let target = "";
  cold.on("console", (message) => {
    const choice = message.text().match(/target = "([^"]+)"/);
    if (choice) target = choice[1];
  });
  await cold.getByRole("button", { name: language.startButtonLabel }).click();
  await cold.waitForURL(home + "play");
  const cards = cold.locator(".letter-card");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 4);
  await cold.waitForFunction(() => window.played.length === 1);
  await cold.getByRole("button", { name: language.listenAgainLabel }).click();
  await cold.waitForFunction(() => window.played.length === 2);
  const choices = (await cards.allInnerTexts()).map((value) => value.trim());
  const correct = choices.indexOf(target);
  assert.ok(correct >= 0);
  await cards.nth((correct + 1) % choices.length).click();
  await cold.waitForFunction(() => window.played.length === 3);
  await cards.nth(correct).click();
  await cold.waitForFunction(() => window.played.length >= 4);
  const played = await cold.evaluate(() => window.played);
  assert.ok(played.every((url) => url.startsWith("blob:")));
  assert.notEqual(played[2], played[3]);
  await cold.goto(home + "play");
  await cold.waitForURL(home);
  await cold.goto(home + "settings");
  await cold.getByText(t.ready).waitFor();
  await cold.goto(home + "assessment");
  await cold.getByText(assessmentText.title).waitFor();
  assert.equal(
    await cold.getByRole("link", { name: assessmentText.home }).first().getAttribute("href"),
    path,
  );
  assert.deepEqual(errors, []);
  console.log("Offline launch, scoped shell, damaged cache recovery and audio playback passed.");
} finally {
  await context?.close();
  await server.stop(true);
  await rm(profile, { recursive: true, force: true });
}

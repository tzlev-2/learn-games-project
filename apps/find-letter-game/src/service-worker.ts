/// <reference lib="webworker" />
import { base, build, files, version } from "$service-worker";
import { gameCaches, isGameRoute, PILOT_PATH } from "./lib/offline/cache";

const worker = self as unknown as ServiceWorkerGlobalScope;
const names = gameCaches(base, version);
const home = base + "/";
const assets = new Set([...build, ...files]);
const entryPoints = build.filter((path) => path.includes("/entry/"));

/** בדיקה מול רשימת הבנייה מונעת אישור של עמוד ישן או של HTML במקום קובץ חסר. */
async function complete(cache: Cache) {
  const page = await cache.match(home);
  if (!page?.ok || !page.headers.get("content-type")?.includes("text/html")) return false;
  const html = await page.text();
  if (!entryPoints.length || !entryPoints.every((path) => html.includes(path))) return false;
  const present = await Promise.all(
    [...assets].map(async (path) => {
      const file = await cache.match(path);
      const mime = file?.headers.get("content-type") ?? "";
      if (file?.status !== 200 || !mime || mime.includes("text/html")) return false;
      if (path.endsWith(".js") && !mime.includes("javascript")) return false;
      if (path.endsWith(".css") && !mime.includes("text/css")) return false;
      if (path.endsWith(".png") && !mime.includes("image/png")) return false;
      return (await file.blob()).size > 0;
    }),
  );
  return present.every(Boolean);
}

async function ensureShell(repair: boolean) {
  const cache = await caches.open(names.shell);
  if (await complete(cache)) return true;
  if (!repair) return false;
  await cache.addAll(
    [home, ...assets].map(
      (path) => new Request(path, { credentials: "omit", cache: "reload", redirect: "error" }),
    ),
  );
  return complete(cache);
}

worker.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      if (base !== PILOT_PATH || !(await ensureShell(true))) throw new Error("Incomplete game shell");
    })(),
  );
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(names.prefix) && key !== names.shell && key !== names.audio) {
          await caches.delete(key);
        }
      }
      await worker.clients.claim();
    })(),
  );
});

// בקשה מפורשת מלוח הצוות. אין קבלה של כתובות, מידע אישי או פקודות מחיקה.
worker.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (
    !port ||
    !event.source ||
    !("url" in event.source) ||
    !event.source.url.startsWith(worker.registration.scope)
  )
    return;
  if (event.data !== "check:" + version && event.data !== "prepare:" + version) {
    port.postMessage("version");
    return;
  }
  event.waitUntil(
    ensureShell(event.data === "prepare:" + version)
      .then((ok) => port.postMessage(ok ? "ready" : "missing"))
      .catch(() => port.postMessage("error")),
  );
});

worker.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== worker.location.origin || request.method !== "GET") return;
  if (assets.has(url.pathname) && !url.search) {
    event.respondWith(
      caches
        .match(url.pathname, { cacheName: names.shell })
        .catch(() => undefined)
        .then((file) => file ?? fetch(request)),
    );
  } else if (request.mode === "navigate" && isGameRoute(base, url.pathname)) {
    event.respondWith(
      (async () => {
        // בניסוי כל המסכים מוגשים מאותו index.html. רק עותק הפתיחה הציבורי שמור.
        const page = await fetch(request, { signal: AbortSignal.timeout(8000) }).catch(() => null);
        if (page?.ok) return page;
        return (await caches.match(home, { cacheName: names.shell })) ?? page ?? Response.error();
      })(),
    );
  }
});

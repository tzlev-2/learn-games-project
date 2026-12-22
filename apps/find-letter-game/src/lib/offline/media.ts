import { version } from "$app/environment";
import { base } from "$app/paths";
import { gameCaches, PILOT_PATH } from "./cache";
import type { AudioPlan } from "./plan";

const cacheName = gameCaches(base, version).audio;

/** הקריאה לניגון משתמשת באותו מטמון שנבדק בלוח הצוות. */
export async function preparedAudio(url: string) {
  if (base !== PILOT_PATH || !("caches" in globalThis)) return;
  try {
    const file = await caches.match(url, { cacheName });
    if (file?.ok) return await file.blob();
  } catch {
    // חסימת אחסון אינה צריכה למנוע ניגון רגיל מהרשת.
  }
}

async function playable(response: Response | undefined, decoder: OfflineAudioContext) {
  if (
    !response ||
    response.status !== 200 ||
    !response.headers.get("content-type")?.startsWith("audio/")
  ) {
    return false;
  }
  try {
    const buffer = await decoder.decodeAudioData(await response.arrayBuffer());
    return buffer.duration > 0;
  } catch {
    return false;
  }
}

/** מורידים רק קבצים חסרים. גם קובץ שהורד נבדק שוב מתוך האחסון לפני אישור. */
export async function inspectAudio(
  plan: AudioPlan,
  prepare: boolean,
  progress: (done: number) => void,
  active: () => boolean,
) {
  const available = new Set<string>();
  let storageError = false;
  let done = 0;
  try {
    if (!prepare && !(await caches.has(cacheName))) return { available, storageError };
    const decoder = new OfflineAudioContext(1, 1, 44100);
    const cache = await caches.open(cacheName);
    const queue = plan.urls.values();
    async function check(url: string) {
      if (await playable(await cache.match(url), decoder)) return true;
      if (!prepare || !active()) return false;
      const response = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        cache: "reload",
        signal: AbortSignal.timeout(15000),
      }).catch(() => undefined);
      if (!response || !(await playable(response.clone(), decoder))) return false;
      await cache.put(url, response);
      return playable(await cache.match(url), decoder);
    }
    // מכפלת אותיות וניקוד יכולה להכיל מאות כרטיסים. מגבילים את העומס על הטאבלט.
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        for (const url of queue) {
          if (!active()) return;
          try {
            if (await check(url)) available.add(url);
          } catch {
            storageError = true;
          }
          progress(++done);
        }
      }),
    );
  } catch {
    storageError = true;
  }
  return { available, storageError };
}

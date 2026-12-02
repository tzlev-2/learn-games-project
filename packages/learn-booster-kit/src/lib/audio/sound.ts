import { err, ok, type Result } from "../result";
import type { AudioCompletion, AudioError } from "./audio-result";
/**
 * צלילי משוב משותפים (playSuccess / playError / playWin) + השמעת קובץ אודיו כללי.
 *
 * כל משחק מגדיר את הנתיבים והעוצמות שלו — הקיט לא קובע איפה הקבצים יושבים
 * (`/sounds/success.mp3`, CDN משותף, manifest של assets וכו').
 *
 * התנהגות (זהה לעותקים שהיו במשחקים):
 * - כל השמעה יוצרת `Audio` חדש — צלילים חופפים לא קוטעים זה את זה.
 * - כשל השמעה (autoplay חסום, קובץ חסר) נרשם ב-console.warn ולא נזרק.
 * - בלי `Audio` גלובלי (SSR / node) — no-op.
 */

/** ממשק מינימלי של HTMLAudioElement — מאפשר הזרקה בבדיקות. */
export interface AudioLike {
  volume: number;
  play(): Promise<void> | void;
  pause?(): void;
  onended: ((ev: Event) => unknown) | null;
  onerror: OnErrorEventHandler | ((ev: unknown) => unknown);
}

export type AudioFactory = (src: string) => AudioLike;

/**
 * הגדרת צליל.
 * `src` — URL קבוע, או פונקציה שמחזירה URL בזמן ההשמעה (למשל lookup ב-manifest);
 * `null`/`undefined` מהפונקציה = הצליל לא זמין → מדלגים בשקט (עם warn).
 */
export interface SoundDef {
  src: string | (() => string | null | undefined);
  /** 0..1. ברירת מחדל: 1 */
  volume?: number;
}

export interface SoundOptions {
  /** יצירת אלמנט אודיו. ברירת מחדל: `new Audio(src)` כשקיים בסביבה. */
  createAudio?: AudioFactory;
}

function defaultFactory(): AudioFactory | null {
  return typeof Audio !== "undefined" ? (src) => new Audio(src) : null;
}

/** פותר את ה-URL של צליל (pure). */
export function resolveSoundSrc(def: SoundDef | undefined): string | null {
  if (!def) return null;
  const src = typeof def.src === "function" ? def.src() : def.src;
  return src ? src : null;
}

/** מנגן צליל קצר (fire-and-forget). מחזיר `true` אם ההשמעה התחילה. */
function fire(
  def: SoundDef | undefined,
  name: string,
  options: SoundOptions,
): boolean {
  const src = resolveSoundSrc(def);
  if (!src) {
    if (def) console.warn(`[sound] "${name}" has no source`);
    return false;
  }
  const factory = options.createAudio ?? defaultFactory();
  if (!factory) return false;
  try {
    const audio = factory(src);
    audio.volume = def?.volume ?? 1;
    const p = audio.play();
    if (p && typeof p.catch === "function") {
      p.catch((e) => console.warn(`[sound] failed to play "${name}"`, e));
    }
    return true;
  } catch (e) {
    console.warn(`[sound] error playing "${name}"`, e);
    return false;
  }
}

export interface SoundPlayer<K extends string> {
  /** מנגן צליל לפי שם. שם שלא הוגדר → no-op. */
  play(name: K): boolean;
  /** האם הוגדר צליל בשם הזה. */
  has(name: K): boolean;
}

/** נגן לסט צלילים בעלי שם. */
export function createSoundPlayer<K extends string>(
  defs: Partial<Record<K, SoundDef>>,
  options: SoundOptions = {},
): SoundPlayer<K> {
  return {
    play: (name) => fire(defs[name], name, options),
    has: (name) => defs[name] !== undefined,
  };
}

/** שמות צלילי המשוב הסטנדרטיים. */
export type UiSoundName = "success" | "error" | "win";

export interface UiSounds extends SoundPlayer<UiSoundName> {
  playSuccess(): void;
  playError(): void;
  /** no-op אם לא הוגדר צליל `win`. */
  playWin(): void;
}

/**
 * צלילי המשוב הסטנדרטיים של משחק.
 *
 * @example
 * export const { playSuccess, playError } = createUiSounds({
 *   success: { src: '/sounds/success.mp3', volume: 0.5 },
 *   error: { src: '/sounds/error.mp3', volume: 0.4 }
 * });
 */
export function createUiSounds(
  defs: Partial<Record<UiSoundName, SoundDef>>,
  options: SoundOptions = {},
): UiSounds {
  const player = createSoundPlayer<UiSoundName>(defs, options);
  return {
    ...player,
    playSuccess: () => void player.play("success"),
    playError: () => void player.play("error"),
    playWin: () => void player.play("win"),
  };
}

export interface PlayAudioOptions extends SoundOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** 0..1. ברירת מחדל: 1 */
  volume?: number;
}

/**
 * מנגן קובץ אודיו ומחכה לסיומו.
 * ה-Promise תמיד מתממש (גם בשגיאה / autoplay חסום) — כדי לא לתקוע רצף משחק.
 */
export async function playAudio(
  src: string,
  options: PlayAudioOptions = {},
): Promise<void> {
  await playAudioResult(src, options);
}

/** משמיע באותו מנוע ומדווח גם על דחייה, ביטול וסיום שלא הגיע. */
export function playAudioResult(
  src: string,
  options: PlayAudioOptions = {},
): Promise<Result<AudioCompletion, AudioError>> {
  return new Promise((resolve) => {
    const factory = options.createAudio ?? defaultFactory();
    if (!factory || !src) {
      resolve(
        err({
          kind: "unavailable",
          summary: "Audio source or engine unavailable",
        }),
      );
      return;
    }
    if (options.signal?.aborted) {
      resolve(err({ kind: "cancelled", summary: "Audio cancelled" }));
      return;
    }
    let audio: AudioLike | undefined;
    let settled = false;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: Result<AudioCompletion, AudioError>) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", cancel);
      if (audio) {
        audio.onended = null;
        audio.onerror = null;
        if (result.isErr()) {
          try {
            audio.pause?.();
          } catch {
            /* הניקוי אינו מחליף את השגיאה המקורית */
          }
        }
      }
      resolve(result);
    };
    const cancel = () =>
      finish(err({ kind: "cancelled", summary: "Audio cancelled" }));
    options.signal?.addEventListener("abort", cancel, { once: true });
    timeout = setTimeout(
      () =>
        finish(err({ kind: "timeout", summary: "Audio completion timed out" })),
      options.timeoutMs ?? 30_000,
    );
    try {
      audio = factory(src);
      audio.volume = options.volume ?? 1;
      audio.onended = () => finish(ok({ engine: "audio", reason: "ended" }));
      audio.onerror = (cause: unknown) =>
        finish(
          err({ kind: "playback", summary: "Audio playback failed", cause }),
        );
      Promise.resolve(audio.play()).catch((cause) =>
        finish(
          err({
            kind:
              cause instanceof Error && cause.name === "NotAllowedError"
                ? "blocked"
                : "playback",
            summary: "Audio play failed",
            cause,
          }),
        ),
      );
    } catch (cause) {
      finish(
        err({ kind: "playback", summary: "Audio creation failed", cause }),
      );
    }
  });
}

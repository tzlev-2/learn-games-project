import { err, ok, type Result } from "../result";
import type { AudioCompletion, AudioError } from "./audio-result";
/**
 * הקראת טקסט (TTS) — Fully Kiosk → Web Speech API → שקט.
 *
 * מחליף את העותקים המקומיים של `speakTTS` במשחקים (sort-cards, passcode, train-addition, wordys).
 * ההתנהגות זהה לעותקים:
 * - ב-Fully Kiosk: `fully.textToSpeech(text)`; Fully לא מדווח על סיום, לכן ה-Promise
 *   מתממש אחרי `fullyDelayMs` (ברירת מחדל 800ms).
 * - אחרת Web Speech: `he-IL`, קצב 0.9, `cancel()` לפני הקראה (interrupt), מתממש ב-end/error.
 * - בלי אף מנוע (SSR / דפדפן ללא תמיכה): מתממש מיד.
 *
 * ה-Promise תמיד מתממש — כדי לא לתקוע רצף משחק.
 */

/** ממשק מינימלי של Fully Kiosk ל-TTS. */
export interface FullyTts {
  textToSpeech(
    text: string,
    localeOrVoice?: string,
    engine?: string,
    queue?: boolean,
  ): void;
}

/** ממשק מינימלי של utterance (תת-קבוצה של SpeechSynthesisUtterance). */
export interface UtteranceLike {
  lang: string;
  rate: number;
  onend: ((ev: unknown) => unknown) | null;
  onerror: ((ev: unknown) => unknown) | null;
}

/** ממשק מינימלי של speechSynthesis. */
export interface SpeechSynthesisLike {
  speak(utterance: never): void;
  cancel(): void;
}

/** סביבת ההקראה — ברירת המחדל נקראת מ-window; בבדיקות מזריקים fakes. */
export interface TtsEnv {
  fully?: FullyTts;
  speechSynthesis?: SpeechSynthesisLike;
  createUtterance?: (text: string) => UtteranceLike;
}

export interface SpeakOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** ברירת מחדל: `he-IL` */
  lang?: string;
  /** ברירת מחדל: 0.9 (מעט לאט, לבהירות) */
  rate?: number;
  /** לבטל הקראה קודמת לפני ההקראה (Web Speech). ברירת מחדל: true */
  interrupt?: boolean;
  /** להשתמש ב-Fully Kiosk כשזמין. ברירת מחדל: true */
  useFully?: boolean;
  /** כמה זמן "להחזיק" את ה-Promise ב-Fully (שאינו מדווח סיום). ברירת מחדל: 800ms */
  fullyDelayMs?: number;
  /** הזרקת סביבה (בדיקות). ברירת מחדל: `getDefaultTtsEnv()` */
  env?: TtsEnv;
}

/** קורא את מנועי ההקראה הזמינים מ-window (ריק ב-SSR). */
export function getDefaultTtsEnv(): TtsEnv {
  if (typeof window === "undefined") return {};
  const w = window as unknown as {
    fully?: FullyTts;
    speechSynthesis?: SpeechSynthesisLike;
  };
  return {
    fully: w.fully,
    speechSynthesis:
      "speechSynthesis" in window ? w.speechSynthesis : undefined,
    createUtterance:
      typeof SpeechSynthesisUtterance !== "undefined"
        ? (text) =>
            new SpeechSynthesisUtterance(text) as unknown as UtteranceLike
        : undefined,
  };
}

/** איזה מנוע ישמש להקראה (pure) — שימושי לבדיקות ולדיבאג. */
export function pickTtsEngine(
  env: TtsEnv,
  useFully = true,
): "fully" | "web-speech" | "none" {
  if (useFully && env.fully) return "fully";
  if (env.speechSynthesis && env.createUtterance) return "web-speech";
  return "none";
}

/** מקריא טקסט. מתממש בסיום ההקראה (או מיד כשאין מנוע). */
let cancelActiveSpeech: (() => SpeechSynthesisLike | undefined) | undefined;

export async function speakText(
  text: string,
  options: SpeakOptions = {},
): Promise<void> {
  await speakTextResult(text, options);
}

/** Fully מאשר רק dispatch; סיום משוער מסומן במפורש בתוצאה. */
export function speakTextResult(
  text: string,
  options: SpeakOptions = {},
): Promise<Result<AudioCompletion, AudioError>> {
  const {
    lang = "he-IL",
    rate = 0.9,
    interrupt = true,
    useFully = true,
    fullyDelayMs = 800,
    env = getDefaultTtsEnv(),
  } = options;
  const interruptedSynth = interrupt ? cancelActiveSpeech?.() : undefined;
  return new Promise((resolve) => {
    const engine = pickTtsEngine(env, useFully);
    if (engine === "none") {
      resolve(err({ kind: "unavailable", summary: "TTS unavailable" }));
      return;
    }
    if (options.signal?.aborted) {
      resolve(err({ kind: "cancelled", summary: "TTS cancelled" }));
      return;
    }
    let settled = false;
    let utterance: UtteranceLike | undefined;
    let estimate: ReturnType<typeof setTimeout> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const finish = (result: Result<AudioCompletion, AudioError>) => {
      if (settled) return;
      settled = true;
      clearTimeout(estimate);
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", cancel);
      if (utterance) {
        utterance.onend = null;
        utterance.onerror = null;
      }
      if (cancelActiveSpeech === cancel) cancelActiveSpeech = undefined;
      resolve(result);
    };
    const cancel = () => {
      finish(err({ kind: "cancelled", summary: "TTS cancelled" }));
      try {
        if (engine === "web-speech") {
          env.speechSynthesis?.cancel();
          return env.speechSynthesis;
        }
      } catch {
        /* כבר בוטל */
      }
    };
    cancelActiveSpeech = cancel;
    options.signal?.addEventListener("abort", cancel, { once: true });
    timeout = setTimeout(() => {
      finish(err({ kind: "timeout", summary: "TTS completion timed out" }));
      if (engine === "web-speech") env.speechSynthesis?.cancel();
    }, options.timeoutMs ?? 30_000);
    try {
      if (engine === "fully") {
        env.fully!.textToSpeech(text);
        estimate = setTimeout(
          () => finish(ok({ engine, reason: "estimated" })),
          fullyDelayMs,
        );
        return;
      }
      const synth = env.speechSynthesis!;
      // קטיעת הבקשה הקודמת כבר ביטלה את אותו מנוע; אין לבטל אותו פעמיים.
      if (interrupt && interruptedSynth !== synth) synth.cancel();
      utterance = env.createUtterance!(text);
      utterance.lang = lang;
      utterance.rate = rate;
      utterance.onend = () =>
        finish(ok({ engine: "web-speech", reason: "ended" }));
      utterance.onerror = (cause) => {
        // דפדפנים מדווחים קטיעה בידי הקראה אחרת כשגיאה; זו אינה תקלת השמעה.
        const code = (cause as { error?: string } | undefined)?.error;
        finish(
          err(
            code === "interrupted" || code === "canceled"
              ? { kind: "cancelled", summary: "TTS interrupted", cause }
              : { kind: "playback", summary: "TTS playback failed", cause },
          ),
        );
      };
      synth.speak(utterance as never);
    } catch (cause) {
      finish(err({ kind: "playback", summary: "TTS dispatch failed", cause }));
    }
  });
}

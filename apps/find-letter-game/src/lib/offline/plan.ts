import { getTtsFilename, TTS_STATIC_PATH } from "learn-booster-kit/content/hebrew-letters";
import type { BoardCard } from "../content/board-card";

export function staticBaseUrl() {
  return import.meta.env?.VITE_STATIC_BASE_URL || "https://static.tzlev.ovh";
}

export function speechUrl(filename: string) {
  return `${staticBaseUrl()}${TTS_STATIC_PATH}/${filename}`;
}

export function feedbackUrls() {
  const path = staticBaseUrl() + "/shared/sounds/";
  return { success: path + "success.mp3?v1", error: path + "error.wav?v1" };
}

/** כל יעד אפשרי, גם בהשמעה ידנית. כרטיסים עם אותה הגייה חולקים הקלטה. */
export function audioPlan(cards: readonly BoardCard[], voice: boolean) {
  const recordings = new Map<string, string[]>();
  const unmapped: string[] = [];
  if (voice) {
    for (const card of cards) {
      const file = getTtsFilename(card.speak.trim());
      if (!file) {
        unmapped.push(card.display);
        continue;
      }
      const url = speechUrl(file);
      recordings.set(url, [...(recordings.get(url) ?? []), card.display]);
    }
  }
  const feedback = Object.values(feedbackUrls());
  return {
    cards: cards.length,
    voice,
    feedback,
    recordings,
    unmapped,
    urls: [...feedback, ...recordings.keys()],
  };
}

export type AudioPlan = ReturnType<typeof audioPlan>;

export function audioSummary(plan: AudioPlan, available: ReadonlySet<string>) {
  const feedback = plan.feedback.filter((url) => available.has(url)).length;
  const missing = [...plan.recordings].flatMap(([url, labels]) => (available.has(url) ? [] : labels));
  const ready =
    plan.cards > 0 &&
    feedback === plan.feedback.length &&
    missing.length === 0 &&
    plan.unmapped.length === 0;
  return { feedback, missing, ready };
}

import { type } from "arktype";
import {
  hasFullyLoginApi,
  startFullyEmbedLogin,
  type EmbedLoginReturn,
  type EmbedLoginSession,
} from "./fully-embed-login";
export type { EmbedLoginReturn, EmbedLoginSession } from "./fully-embed-login";

export const EmbedCheckSchema = type({
  status: "'embeddable' | 'blocked' | 'login-required' | 'unreachable'",
  reason: "string",
});
export type EmbedCheckResult = typeof EmbedCheckSchema.infer;
export const EMBED_READY_TIMEOUT_MS = 8000;
const ReadyMessageSchema = type({ type: "'lg-embed-ready'", version: "1" });

/** ב-Fully נדרשות פעולות ניהול טאב; אין תלות בפס טאבים או בכפתור Back. */
export function hasEmbedLoginNavigation(fully: unknown): boolean {
  if (fully === undefined || fully === null) return true;
  return hasFullyLoginApi(fully);
}

/** קריאה בלבד ליכולות Fully; הגדרות המכשיר אינן משתנות מהאתר. */
export function openEmbedLogin(
  url: string,
  onReturn: (reason: EmbedLoginReturn) => void = () => {},
): EmbedLoginSession | null {
  const browser = window as Window & { fully?: unknown };
  if (browser.fully !== undefined && browser.fully !== null) {
    return startFullyEmbedLogin(
      browser.fully,
      url,
      () => {
        window.open(url, "_blank", "noopener,noreferrer");
      },
      onReturn,
    );
  }
  try {
    window.open(url, "_blank", "noopener,noreferrer");
  } catch {
    return null;
  }
  return { managed: false, cancel() {} };
}

/** endpoint זמין רק כשהאפליקציה נבנתה במפורש תחת הפורטל. */
export function embedCheckEndpoint(basePath: string): string | undefined {
  return basePath.startsWith("/games/") ? "/api/embed-check" : undefined;
}

/** הודעת מוכן מאושרת רק מהחלון ומה-origin של ה-frame הפעיל. */
export function isEmbedReadyMessage(
  event: Pick<MessageEvent, "data" | "origin" | "source">,
  url: string,
  source: Window | null,
): boolean {
  try {
    return (
      source !== null &&
      event.source === source &&
      event.origin === new URL(url).origin &&
      !(ReadyMessageSchema(event.data) instanceof type.errors)
    );
  } catch {
    return false;
  }
}

/** בדיקת אזהרה למורה; ביטול אינו שגיאה, ובנייה עצמאית אינה שולחת בקשה. */
export async function fetchEmbedCheck(
  url: string,
  endpoint: string | undefined,
  signal: AbortSignal,
  fetcher: typeof fetch = globalThis.fetch,
): Promise<EmbedCheckResult | null> {
  if (!endpoint || !url.trim()) return null;
  try {
    const response = await fetcher(
      `${endpoint}?${new URLSearchParams({ url })}`,
      {
        signal,
        credentials: "omit",
        headers: { Accept: "application/json" },
      },
    );
    if (!response.ok)
      return { status: "unreachable", reason: "check-unavailable" };
    const result = EmbedCheckSchema(await response.json());
    return result instanceof type.errors
      ? { status: "unreachable", reason: "invalid-check-response" }
      : result;
  } catch {
    return signal.aborted
      ? null
      : { status: "unreachable", reason: "check-unavailable" };
  }
}

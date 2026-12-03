import { type } from "arktype";

const TabsSchema = type({
  index: "number.integer >= 0",
  "currentUrl?": "string",
  "url?": "string",
}).array();
interface FullyLoginApi {
  getTabList(): string;
  getThisTabIndex(): number;
  closeTabByIndex(index: number): void;
  focusTabByIndex(index: number): void;
}
export type EmbedLoginReturn =
  "returned" | "closed" | "timeout" | "unavailable";
export interface EmbedLoginSession {
  managed: boolean;
  cancel(): void;
}
export const EMBED_LOGIN_MAX_MS = 5 * 60 * 1000;
const POLL_MS = 1500;
let activeSession: EmbedLoginSession | undefined;

/** יכולות הטאבים נבדקות בלי קריאה או כתיבה של הגדרות המכשיר. */
export function hasFullyLoginApi(value: unknown): value is FullyLoginApi {
  if (typeof value !== "object" || value === null) return false;
  return [
    "getTabList",
    "getThisTabIndex",
    "closeTabByIndex",
    "focusTabByIndex",
  ].every(
    (name) => name in value && typeof Reflect.get(value, name) === "function",
  );
}

/** כתובת יעד היא רמז לחזרה מהכניסה, ולא הוכחה לזהות או למוכנות הלוח. */
export function isEmbedLoginDestination(
  current: string,
  target: string,
): boolean {
  try {
    const url = new URL(current);
    return (
      url.protocol === "https:" &&
      url.host === new URL(target).host &&
      !url.hostname.endsWith(".cloudflareaccess.com") &&
      !url.pathname.startsWith("/cdn-cgi/access/")
    );
  } catch {
    return false;
  }
}

function readTabs(api: FullyLoginApi) {
  try {
    const tabs = TabsSchema(JSON.parse(api.getTabList()));
    return tabs instanceof type.errors ||
      new Set(tabs.map((t) => t.index)).size !== tabs.length
      ? null
      : tabs;
  } catch {
    return null;
  }
}

/** ניהול טאב יחיד מהמשחק; ללא hooks או שינויי תצורה של Fully. */
export function startFullyEmbedLogin(
  value: unknown,
  url: string,
  openTab: () => void,
  onReturn: (reason: EmbedLoginReturn) => void,
): EmbedLoginSession | null {
  if (!hasFullyLoginApi(value) || activeSession) return null;
  try {
    if (new URL(url).protocol !== "https:") return null;
  } catch {
    return null;
  }
  const api = value;
  const before = readTabs(api);
  let gameIndex: number;
  try {
    gameIndex = api.getThisTabIndex();
  } catch {
    return null;
  }
  // אינדקסים אינם מזהים קבועים. מתחילים מטאב משחק יחיד כדי לא לסגור טאב זר.
  if (!before || before.length !== 1 || before[0].index !== gameIndex)
    return null;
  let ownedIndex: number | undefined;
  let destinationSamples = 0;
  let done = false;
  const startedAt = Date.now();
  let interval: ReturnType<typeof setInterval>;
  let deadline: ReturnType<typeof setTimeout>;
  function finish(reason: EmbedLoginReturn, notify = true) {
    if (done) return;
    done = true;
    clearInterval(interval);
    clearTimeout(deadline);
    window.removeEventListener("pagehide", cancel);
    const tabs = readTabs(api);
    try {
      const currentGame = api.getThisTabIndex();
      if (
        ownedIndex === undefined &&
        tabs?.length === 2 &&
        currentGame === gameIndex
      ) {
        ownedIndex = tabs.find((t) => t.index !== gameIndex)?.index;
      }
      if (
        ownedIndex !== undefined &&
        ownedIndex !== currentGame &&
        tabs &&
        tabs.length > 1 &&
        tabs.some((t) => t.index === ownedIndex)
      ) {
        api.closeTabByIndex(ownedIndex);
      }
      api.focusTabByIndex(api.getThisTabIndex());
    } catch {
      reason = "unavailable";
    }
    activeSession = undefined;
    if (notify) onReturn(reason);
  }
  function cancel() {
    finish("closed", false);
  }
  function poll() {
    if (done) return;
    const tabs = readTabs(api);
    if (!tabs) return; // שגיאה זמנית אינה יוצרת טאב נוסף; deadline נשאר פעיל.
    if (ownedIndex === undefined) {
      const added = tabs.filter((t) => t.index !== gameIndex);
      if (added.length === 1) ownedIndex = added[0].index;
      else if (Date.now() - startedAt >= 5000) finish("unavailable");
      if (ownedIndex === undefined) return;
    }
    const login = tabs.find((t) => t.index === ownedIndex);
    if (!login) {
      finish("closed");
      return;
    }
    // שתי דגימות רצופות מונעות סגירה מיד עם כתובת הפתיחה לפני הפניה ל-Access.
    destinationSamples = isEmbedLoginDestination(
      login.currentUrl ?? login.url ?? "",
      url,
    )
      ? destinationSamples + 1
      : 0;
    if (destinationSamples >= 2) finish("returned");
  }
  const session: EmbedLoginSession = { managed: true, cancel };
  activeSession = session;
  interval = setInterval(poll, POLL_MS);
  deadline = setTimeout(() => {
    poll();
    finish("timeout");
  }, EMBED_LOGIN_MAX_MS);
  window.addEventListener("pagehide", cancel);
  try {
    openTab();
  } catch {
    finish("unavailable", false);
    return null;
  }
  return session;
}

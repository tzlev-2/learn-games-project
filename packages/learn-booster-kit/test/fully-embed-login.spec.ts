// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import {
  EMBED_LOGIN_MAX_MS,
  isEmbedLoginDestination,
  startFullyEmbedLogin,
  type EmbedLoginSession,
} from "../src/lib/embed/fully-embed-login";
import { openEmbedLogin } from "../src/lib/embed/embedding";
import EmbedCheck from "../src/ui/components/EmbedCheck.svelte";
import { language } from "../src/ui/language";

const target = "https://board.example.com/s/1";
const access =
  "https://school.cloudflareaccess.com/cdn-cgi/access/login/board.example.com";
let session: EmbedLoginSession | null;
let component: ReturnType<typeof mount> | undefined;
beforeEach(() => {
  vi.useFakeTimers();
  session = null;
});
afterEach(async () => {
  if (component) await unmount(component);
  component = undefined;
  session?.cancel();
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
function fixture(initial = access) {
  let tabs = [
    {
      index: 0,
      currentUrl: "https://games.example.com/games/passcode/settings",
    },
  ];
  const api = {
    getTabList: vi.fn(() => JSON.stringify(tabs)),
    getThisTabIndex: vi.fn(() => 0),
    closeTabByIndex: vi.fn((index: number) => {
      tabs = tabs.filter((t) => t.index !== index);
    }),
    focusTabByIndex: vi.fn(),
    getBooleanSetting: vi.fn(() => "false"),
    setBooleanSetting: vi.fn(),
  };
  const open = vi.fn(() => {
    tabs.push({ index: 1, currentUrl: initial });
  });
  const returned = vi.fn();
  return {
    api,
    open,
    returned,
    setUrl(url: string) {
      tabs[1].currentUrl = url;
    },
    removeLogin() {
      tabs = tabs.filter((t) => t.index !== 1);
    },
    addOther() {
      tabs.push({ index: 2, currentUrl: "https://unrelated.example.com" });
    },
    start() {
      session = startFullyEmbedLogin(api, target, open, returned);
      return session;
    },
  };
}
describe("ניהול טאב התחברות ב-Fully", () => {
  it("פותח עם פס טאבים כבוי בלי לקרוא או לשנות הגדרות", () => {
    const f = fixture();
    expect(f.start()?.managed).toBe(true);
    expect(f.open).toHaveBeenCalledOnce();
    expect(f.api.getBooleanSetting).not.toHaveBeenCalled();
    expect(f.api.setBooleanSetting).not.toHaveBeenCalled();
  });
  it("ממתין ב-Access, חוזר רק אחרי שתי דגימות של host היעד ומפסיק מעקב", async () => {
    const f = fixture();
    f.start();
    await vi.advanceTimersByTimeAsync(4500);
    expect(f.api.closeTabByIndex).not.toHaveBeenCalled();
    f.setUrl(target);
    await vi.advanceTimersByTimeAsync(1500);
    expect(f.returned).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    expect(f.api.closeTabByIndex).toHaveBeenCalledExactlyOnceWith(1);
    expect(f.api.focusTabByIndex).toHaveBeenCalledExactlyOnceWith(0);
    expect(f.returned).toHaveBeenCalledWith("returned");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("כתובת פתיחה לפני הפניה אינה מסיימת אחרי דגימה אחת", async () => {
    const f = fixture(target);
    f.start();
    await vi.advanceTimersByTimeAsync(1500);
    f.setUrl(access);
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.api.closeTabByIndex).not.toHaveBeenCalled();
  });
  it("host דומה או דף Access על אותו host אינם מוכיחים חזרה", async () => {
    const f = fixture();
    f.start();
    for (const url of [
      "https://board.example.com.evil.test",
      "https://sub.board.example.com",
      "https://board.example.com/cdn-cgi/access/login",
      "http://board.example.com",
      "about:blank",
    ]) {
      f.setUrl(url);
      await vi.advanceTimersByTimeAsync(3000);
    }
    expect(f.api.closeTabByIndex).not.toHaveBeenCalled();
    expect(isEmbedLoginDestination(target, target)).toBe(true);
  });
  it("חמש דקות מנקות את טאב הכניסה ומחזירות למשחק בלי לטעון שהתחבר", async () => {
    const f = fixture();
    f.start();
    await vi.advanceTimersByTimeAsync(EMBED_LOGIN_MAX_MS);
    expect(f.api.closeTabByIndex).toHaveBeenCalledExactlyOnceWith(1);
    expect(f.api.focusTabByIndex).toHaveBeenCalledExactlyOnceWith(0);
    expect(f.returned).toHaveBeenCalledExactlyOnceWith("timeout");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("סגירה מבחוץ מחזירה למשחק בלי לסגור אותו", async () => {
    const f = fixture();
    f.start();
    await vi.advanceTimersByTimeAsync(1500);
    f.removeLogin();
    await vi.advanceTimersByTimeAsync(1500);
    expect(f.api.closeTabByIndex).not.toHaveBeenCalled();
    expect(f.returned).toHaveBeenCalledWith("closed");
    expect(f.api.focusTabByIndex).toHaveBeenCalledWith(0);
  });
  it("ביטול לפני הפעימה הראשונה סוגר את הטאב שנפתח ולא מפעיל callback", () => {
    const f = fixture();
    f.start()?.cancel();
    expect(f.api.closeTabByIndex).toHaveBeenCalledWith(1);
    expect(f.returned).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("יציאת המשחק מנקה את הטאב והמאזינים", () => {
    const f = fixture();
    f.start();
    window.dispatchEvent(new Event("pagehide"));
    expect(f.api.closeTabByIndex).toHaveBeenCalledWith(1);
    expect(f.returned).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("מונע פעולות מקבילות ולא סוגר טאב זר שנוסף מאוחר יותר", async () => {
    const f = fixture();
    f.start();
    expect(startFullyEmbedLogin(f.api, target, f.open, f.returned)).toBeNull();
    await vi.advanceTimersByTimeAsync(1500);
    f.addOther();
    f.setUrl(target);
    await vi.advanceTimersByTimeAsync(3000);
    expect(f.api.closeTabByIndex.mock.calls).toEqual([[1]]);
    expect(f.open).toHaveBeenCalledOnce();
  });
  it("לא מתחיל כשכבר יש טאבים אחרים או כשה-API חסר", () => {
    const f = fixture();
    f.addOther();
    expect(f.start()).toBeNull();
    expect(f.open).not.toHaveBeenCalled();
    expect(startFullyEmbedLogin({}, target, f.open, f.returned)).toBeNull();
    expect(
      startFullyEmbedLogin(f.api, "javascript:alert(1)", f.open, f.returned),
    ).toBeNull();
  });
  it("popup שלא נפתח מסתיים בלי לסגור את המשחק", async () => {
    const f = fixture();
    session = startFullyEmbedLogin(f.api, target, () => {}, f.returned);
    await vi.advanceTimersByTimeAsync(6000);
    expect(f.returned).toHaveBeenCalledWith("unavailable");
    expect(f.api.closeTabByIndex).not.toHaveBeenCalled();
  });
  it("דפדפן רגיל פותח טאב רגיל ללא ניהול או טיימר", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    session = openEmbedLogin(target);
    expect(session?.managed).toBe(false);
    expect(open).toHaveBeenCalledWith(target, "_blank", "noopener,noreferrer");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("מסך המורה בודק שוב אחרי חזרה ומנקה טאב בפירוק", async () => {
    const f = fixture();
    vi.stubGlobal("fully", f.api);
    vi.spyOn(window, "open").mockImplementation(() => {
      f.open();
      return null;
    });
    const fetcher = vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              status: "login-required",
              reason: "login-redirect",
            }),
          ),
        ),
      );
    vi.stubGlobal("fetch", fetcher);
    component = mount(EmbedCheck, {
      target: document.body,
      props: { url: target, endpoint: "/api/embed-check" },
    });
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    flushSync();
    const login = [...document.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === language.embed.login,
    )!;
    login.click();
    flushSync();
    expect(document.body.textContent).toContain(
      language.embed.managedReturnFromLogin,
    );
    f.setUrl(target);
    await vi.advanceTimersByTimeAsync(3000);
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    flushSync();
    expect(fetcher).toHaveBeenCalledTimes(2);
    const retry = [...document.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === language.embed.login,
    )!;
    expect(retry.disabled).toBe(false);
    retry.click();
    flushSync();
    await unmount(component);
    component = undefined;
    expect(f.api.closeTabByIndex).toHaveBeenCalledTimes(2);
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, mount, unmount } from "svelte";
import { writable } from "svelte/store";
import {
  embedCheckEndpoint,
  fetchEmbedCheck,
  isEmbedReadyMessage,
  hasEmbedLoginNavigation,
} from "../src/lib/embed/embedding";
import EmbedCheck from "../src/ui/components/EmbedCheck.svelte";
import EmbedLoginPrompt from "../src/ui/components/EmbedLoginPrompt.svelte";
import SiteBoosterMain from "../src/ui/SiteBoosterMain.svelte";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import { language } from "../src/ui/language";
import { language as student } from "../src/lib/language";
import type {
  MediaOutcome,
  SiteBoosterControls,
  TimerController,
} from "../src/types";

// jsdom אינו מממש Web Animations; מחוות AdminGate עצמה נשארת אמיתית.
vi.mock("svelte/transition", () => ({ fade: () => ({ duration: 0 }) }));

let instance: ReturnType<typeof mount> | undefined;
afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("בדיקת הטמעה ופרוטוקול מוכן", () => {
  it("דפדפן רגיל אינו דורש Fully, וב-Fully נדרשות פעולות ניהול ולא הגדרות", () => {
    expect(hasEmbedLoginNavigation(undefined)).toBe(true);
    const read = vi.fn(() => "false");
    expect(
      hasEmbedLoginNavigation({
        getBooleanSetting: read,
        getTabList() {},
        getThisTabIndex() {},
        closeTabByIndex() {},
        focusTabByIndex() {},
      }),
    ).toBe(true);
    expect(read).not.toHaveBeenCalled();
    expect(hasEmbedLoginNavigation({ getTabList() {} })).toBe(false);
    expect(hasEmbedLoginNavigation({})).toBe(false);
  });
  it("מונע טאב כניסה ללא דרך חזרה ומסביר למורה בלי לשנות את Fully", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({
              status: "login-required",
              reason: "login-redirect",
            }),
          ),
        ),
    );
    const set = vi.fn();
    vi.stubGlobal("fully", {
      getBooleanSetting: () => "false",
      setBooleanSetting: set,
    });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    instance = mount(EmbedCheck, {
      target: document.body,
      props: { url: "https://board.example.com", endpoint: "/api/embed-check" },
    });
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    flushSync();
    const login = [...document.querySelectorAll("button")].find(
      (x) => x.textContent?.trim() === language.embed.login,
    )!;
    login.click();
    flushSync();
    expect(open).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain(
      language.embed.tabNavigationRequired,
    );
    expect(login.disabled).toBe(false);
  });
  it("מבדיל בין פורטל לבנייה עצמאית, בלי לנחש לפי referrer", async () => {
    expect(embedCheckEndpoint("/games/wordys")).toBe("/api/embed-check");
    expect(embedCheckEndpoint("")).toBeUndefined();
    expect(embedCheckEndpoint("/games")).toBeUndefined();
    const fetcher = vi.fn<typeof fetch>();
    expect(
      await fetchEmbedCheck(
        "https://example.com",
        undefined,
        new AbortController().signal,
        fetcher,
      ),
    ).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("מאמת payload, origin ו-window של frame יחיד", () => {
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    const source = iframe.contentWindow;
    const message = {
      data: { type: "lg-embed-ready", version: 1 },
      origin: "https://board.example.com",
      source,
    };
    expect(
      isEmbedReadyMessage(message, "https://board.example.com/s/1", source),
    ).toBe(true);
    expect(
      isEmbedReadyMessage(
        { ...message, origin: "https://evil.example.com" },
        "https://board.example.com",
        source,
      ),
    ).toBe(false);
    expect(
      isEmbedReadyMessage(
        { ...message, source: window },
        "https://board.example.com",
        source,
      ),
    ).toBe(false);
    expect(
      isEmbedReadyMessage(
        { ...message, data: { type: "lg-embed-ready", version: 2 } },
        "https://board.example.com",
        source,
      ),
    ).toBe(false);
    expect(
      isEmbedReadyMessage(
        { ...message, data: null },
        "https://board.example.com",
        source,
      ),
    ).toBe(false);
  });
  it("מסך המורה מציג התחברות ובדיקה חוזרת, בלי לחסום שמירה ובלי לצבור לחיצות פתיחה", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "login-required",
          reason: "login-redirect",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetcher);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    instance = mount(EmbedCheck, {
      target: document.body,
      props: {
        url: "https://board.example.com/sets",
        endpoint: "/api/embed-check",
      },
    });
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    flushSync();
    expect(document.body.textContent).toContain(language.embed.loginRequired);
    expect(document.body.textContent).toContain(language.embed.anonymousNote);
    const buttons = [...document.querySelectorAll("button")];
    const login = buttons.find(
      (x) => x.textContent?.trim() === language.embed.login,
    )!;
    expect(login.disabled).toBe(false);
    login.click();
    flushSync();
    expect(open).toHaveBeenCalledWith(
      "https://board.example.com/sets",
      "_blank",
      "noopener,noreferrer",
    );
    expect(login.disabled).toBe(true);
    login.click();
    expect(open).toHaveBeenCalledTimes(1);
    expect(
      buttons.some((x) => x.textContent?.trim() === language.embed.recheck),
    ).toBe(true);
  });
  it("אין כפתור התחברות כשאתר חוסם iframe", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ status: "blocked", reason: "x-frame-options" }),
          ),
        ),
    );
    instance = mount(EmbedCheck, {
      target: document.body,
      props: { url: "https://example.com", endpoint: "/api/embed-check" },
    });
    flushSync();
    await vi.advanceTimersByTimeAsync(350);
    flushSync();
    expect(document.body.textContent).toContain(language.embed.blocked);
    expect(
      [...document.querySelectorAll("button")].some(
        (x) => x.textContent === language.embed.login,
      ),
    ).toBe(false);
  });
  it("דורש AdminGate לפני קישור התחברות במסך התלמיד", async () => {
    vi.useFakeTimers();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    instance = mount(EmbedLoginPrompt, {
      target: document.body,
      props: { url: "https://board.example.com/s/1" },
    });
    flushSync();
    expect(document.body.textContent).toContain(student.siteLoginRequired);
    expect(document.querySelector("a")).toBeNull();
    const gate = document.querySelector("button")!;
    gate.click();
    flushSync();
    expect(open).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1100);
    gate.click();
    await vi.advanceTimersByTimeAsync(100);
    gate.click();
    flushSync();
    const login = document.querySelector("button")!;
    expect(login.textContent).toBe(student.embedLogin);
    login.click();
    flushSync();
    expect(open).toHaveBeenCalledOnce();
    expect(login.disabled).toBe(true);
  });
});

describe("מחזור iframe ופרוטוקול אופציונלי", () => {
  function render(expectReady?: boolean, rewardType: "site" | "board" = "site") {
    vi.useFakeTimers();
    const time = writable(20000);
    const timer: TimerController = {
      time,
      start: vi.fn(),
      stop: vi.fn(),
      pause: vi.fn(),
      configure: vi.fn(),
      onDone: () => new Promise(() => {}),
      getTime: () => "20",
      subscribe: () => () => {},
    };
    const events: MediaOutcome[] = [];
    const component = mount(SiteBoosterMain, {
      target: document.body,
      props: {
        config: { ...getDefaultBoosterConfig(), rewardType },
        timer,
        requestId: "reward-test",
        expectReady,
        readyTimeoutMs: 1000,
      },
    });
    instance = component;
    flushSync();
    const controls: SiteBoosterControls = component.boosterController;
    controls.subscribeOutcome?.((event) => events.push(event));
    controls.setUrl("https://board.example.com/s/1");
    controls.show();
    flushSync();
    return {
      controls,
      timer,
      time,
      events,
      iframe: document.querySelector("iframe")!,
    };
  }
  it("כותרת לוח מציגה שם וטיימר בלבד, ושומרת כתובת ותיאור iframe", () => {
    const { iframe, time } = render(false, "board");
    expect(document.querySelector("h2")?.textContent?.trim()).toBe(
      `${student.boardTitle} • 00:20`,
    );
    expect(iframe.getAttribute("src")).toBe("https://board.example.com/s/1");
    expect(iframe.getAttribute("title")).toBe("board.example.com");
    time.set(9000);
    flushSync();
    expect(document.querySelector("h2")?.textContent?.trim()).toBe(
      `${student.boardTitle} • 00:09`,
    );
  });
  it("כותרת אתר רגיל ממשיכה להציג גם את ה-host לצד הטיימר", () => {
    const { iframe, time } = render(false, "site");
    expect(document.querySelector("h2")?.textContent?.trim()).toBe(
      `${student.siteTitle} • 00:20 board.example.com`,
    );
    expect(iframe.getAttribute("src")).toBe("https://board.example.com/s/1");
    time.set(9000);
    flushSync();
    expect(document.querySelector("h2")?.textContent?.trim()).toBe(
      `${student.siteTitle} • 00:09 board.example.com`,
    );
  });
  it("כבוי כברירת מחדל: אין אבחנת כניסה מהיעדר הודעה", async () => {
    const { iframe, events, timer } = render();
    expect(iframe.getAttribute("allow")).toContain("autoplay");
    expect(iframe.hasAttribute("sandbox")).toBe(false);
    iframe.dispatchEvent(new Event("load"));
    flushSync();
    await vi.advanceTimersByTimeAsync(8000);
    flushSync();
    expect(document.body.textContent).not.toContain(student.siteLoginRequired);
    expect(events.map((x) => x.status)).toContain("playing");
    expect(timer.start).toHaveBeenCalledOnce();
  });
  it("load אינו הודעת מוכן; timeout מציג מורה והטיימר ממשיך", async () => {
    const { iframe, events, timer, controls } = render(true);
    iframe.dispatchEvent(new Event("load"));
    flushSync();
    expect(events).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1000);
    flushSync();
    expect(document.body.textContent).toContain(student.siteLoginRequired);
    expect(events.map((x) => x.status)).toContain("login-required");
    expect(timer.start).toHaveBeenCalledOnce();
    expect(timer.stop).not.toHaveBeenCalled();
    controls.hide();
    flushSync();
    expect(timer.stop).toHaveBeenCalledOnce();
  });
  it("הודעה אמיתית מה-frame מבטלת timeout, הודעה זרה אינה מוכיחה טעינה", async () => {
    const { iframe, events } = render(true);
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "lg-embed-ready", version: 1 },
        origin: "https://evil.example.com",
        source: iframe.contentWindow,
      }),
    );
    flushSync();
    expect(events).toHaveLength(0);
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "lg-embed-ready", version: 1 },
        origin: "https://board.example.com",
        source: iframe.contentWindow,
      }),
    );
    flushSync();
    await vi.advanceTimersByTimeAsync(1500);
    flushSync();
    expect(events.map((x) => x.status)).toEqual(["playing"]);
    expect(document.body.textContent).not.toContain(student.siteLoginRequired);
  });
  it("cleanup מונע הודעות ו-timeout מאוחרים אחרי סגירה", async () => {
    const { controls, events } = render(true);
    controls.hide();
    flushSync();
    await vi.advanceTimersByTimeAsync(1500);
    flushSync();
    expect(events.map((x) => x.status)).toEqual(["closed"]);
    expect(document.querySelector("iframe")).toBeNull();
  });
  it("חזרה מטאב Fully בונה iframe מחדש בלי להתחיל את טיימר הפרס שוב", async () => {
    const { timer } = render(true);
    let tabs = [
      { index: 0, currentUrl: "https://games.example.com/games/passcode/" },
    ];
    vi.stubGlobal("fully", {
      getTabList: () => JSON.stringify(tabs),
      getThisTabIndex: () => 0,
      closeTabByIndex: (i: number) => {
        tabs = tabs.filter((t) => t.index !== i);
      },
      focusTabByIndex: vi.fn(),
    });
    vi.spyOn(window, "open").mockImplementation(() => {
      tabs.push({
        index: 1,
        currentUrl: "https://school.cloudflareaccess.com/login",
      });
      return null;
    });
    await vi.advanceTimersByTimeAsync(1000);
    flushSync();
    const gate = document.querySelector<HTMLButtonElement>(
      ".login-prompt button",
    )!;
    gate.click();
    await vi.advanceTimersByTimeAsync(1100);
    gate.click();
    await vi.advanceTimersByTimeAsync(100);
    gate.click();
    flushSync();
    document.querySelector<HTMLButtonElement>(".login-prompt button")!.click();
    flushSync();
    tabs[1].currentUrl = "https://board.example.com/s/1";
    await vi.advanceTimersByTimeAsync(3000);
    flushSync();
    await Promise.resolve();
    flushSync();
    expect(document.querySelector("iframe")?.getAttribute("src")).toBe(
      "https://board.example.com/s/1",
    );
    expect(timer.start).toHaveBeenCalledTimes(1);
    expect(timer.stop).not.toHaveBeenCalled();
    expect(tabs).toHaveLength(1);
  });
});

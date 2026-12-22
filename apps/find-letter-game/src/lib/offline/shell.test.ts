import { afterEach, describe, expect, it, vi } from "vitest";
import { inspectShell } from "./shell";

afterEach(() => vi.unstubAllGlobals());

describe("בדיקת פתיחה קרה", () => {
  it("עובד של משחק אחר אינו אישור לפתיחה בלי רשת", async () => {
    const postMessage = vi.fn();
    vi.stubGlobal("caches", {});
    vi.stubGlobal("navigator", {
      serviceWorker: { controller: { scriptURL: location.origin + "/service-worker.js", postMessage } },
    });
    expect(await inspectShell(false)).toBe("missing");
    expect(postMessage).not.toHaveBeenCalled();
  });

  it("גרסה שממתינה להתקנה מחייבת פתיחה מחדש", async () => {
    const scope = location.origin + "/find-letter/";
    vi.stubGlobal("caches", {});
    vi.stubGlobal("navigator", {
      serviceWorker: {
        controller: { scriptURL: scope + "service-worker.js" },
        getRegistration: async () => ({ scope, waiting: {} }),
      },
    });
    expect(await inspectShell(false)).toBe("version");
  });

  it("אינו מציג הצלחה כשאין תמיכה או כשנחסמה הגישה לשירות", async () => {
    vi.stubGlobal("navigator", {});
    expect(await inspectShell(false)).toBe("unsupported");
    vi.stubGlobal("navigator", {
      get serviceWorker() {
        throw new DOMException();
      },
    });
    expect(await inspectShell(true)).toBe("error");
  });
});

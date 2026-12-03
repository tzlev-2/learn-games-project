// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDefaultBoosterConfig } from "../src/lib/config/default-config";
import {
  decodeBoosterConfig,
  mergeConfigCandidate,
} from "../src/lib/config/config-validation";
import {
  PROFILES_KEY,
  CONFIG_KEY,
  writeStored,
} from "../src/lib/config/config-storage";
import * as profiles from "../src/lib/config/profile-manager";
import * as manager from "../src/lib/config/config-manager";
import { settingsSaveErrorMessage } from "../src/ui/components/save-feedback";
import { language } from "../src/ui/language";
const cfg = () => ({
  ...getDefaultBoosterConfig(),
  rewardType: "site" as const,
});
beforeEach(async () => {
  vi.restoreAllMocks();
  localStorage.clear();
  profiles._resetProfilesStateForTesting();
  await manager.initializeConfig();
});
afterEach(() => vi.restoreAllMocks());
describe("אמינות שמירה על בסיס profiles v3", () => {
  it("ממגר קונפיג v1 בלי לשנות את הקלט ודוחה גרסה עתידית או עריכה פגומה", () => {
    const raw = Object.freeze({
      schemaVersion: 1,
      turnsPerReward: -2,
      rewardDisplayDurationMs: 7000,
    });
    const decoded = decodeBoosterConfig(raw)._unsafeUnwrap();
    expect(decoded.value).toMatchObject({
      schemaVersion: 4,
      booster: { boardUrl: "" },
      turnsPerReward: 1,
      rewardDisplayDurationMs: 7000,
    });
    expect(decoded.warnings).toEqual(["turnsPerReward"]);
    expect(raw.turnsPerReward).toBe(-2);
    expect(decodeBoosterConfig({ ...raw, schemaVersion: 99 }).isErr()).toBe(
      true,
    );
    expect(decodeBoosterConfig(raw, false).isErr()).toBe(true);
  });
  it("מחליף מערכים על עותק פרטי", () => {
    const original = cfg();
    const before = structuredClone(original);
    const merged = mergeConfigCandidate(original, {
      video: {
        videos: [{ url: "https://example.test/a.mp4", mimeType: "video/mp4" }],
      },
    });
    expect(original).toEqual(before);
    expect(merged).toMatchObject({
      video: {
        source: original.video.source,
        videos: [{ url: "https://example.test/a.mp4", mimeType: "video/mp4" }],
      },
    });
  });
  it("שומר רק פרופילים ומסנכרן החלפה בלי מפתח מראה", async () => {
    await manager.updateConfigResult({ ...cfg(), turnsPerReward: 2 });
    const second = profiles.createProfile({
      name: "Second",
      boosterConfig: { ...cfg(), turnsPerReward: 5 },
    });
    profiles.setActiveProfile(second.id);
    expect(manager.getAllConfig().turnsPerReward).toBe(5);
    expect(localStorage.getItem(CONFIG_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(PROFILES_KEY)!).schemaVersion).toBe(
      3,
    );
  });
  it("משאיר זיכרון ואחסון קודמים כשהכתיבה נכשלת", async () => {
    const config = manager.getAllConfig();
    const state = profiles.getProfilesState();
    const raw = localStorage.getItem(PROFILES_KEY);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    const result = await manager.updateConfigResult({ turnsPerReward: 8 });
    expect(result._unsafeUnwrapErr().kind).toBe("storage");
    expect(manager.getAllConfig()).toEqual(config);
    expect(profiles.getProfilesState()).toEqual(state);
    expect(localStorage.getItem(PROFILES_KEY)).toBe(raw);
  });
  it("דוחה שמירה כשהמסמך השתנה בטאב אחר, בלי לפרסם מועמד", async () => {
    const before = manager.getAllConfig();
    const state = profiles.getProfilesState();
    const other = JSON.stringify({ ...state, uiEnabled: !state.uiEnabled });
    localStorage.setItem(PROFILES_KEY, other);
    expect(
      (
        await manager.updateConfigResult({ turnsPerReward: 9 })
      )._unsafeUnwrapErr().kind,
    ).toBe("conflict");
    expect(localStorage.getItem(PROFILES_KEY)).toBe(other);
    expect(manager.getAllConfig()).toEqual(before);
    expect(profiles.getProfilesState()).toEqual(state);
  });
  it("מגבה raw לפני נרמול פרופילים, ושמירה שגרתית אינה מייצרת גיבויים נוספים", async () => {
    const raw = JSON.stringify({
      ...profiles.getProfilesState(),
      schemaVersion: 2,
    });
    localStorage.setItem(PROFILES_KEY, raw);
    profiles._resetProfilesStateForTesting();
    await manager.initializeConfig();
    const backups = Object.keys(localStorage).filter((key) =>
      key.startsWith(`${PROFILES_KEY}:raw-backup:`),
    );
    expect(backups).toHaveLength(1);
    expect(localStorage.getItem(backups[0])).toBe(raw);
    for (let n = 2; n < 10; n++)
      expect(
        (await manager.updateConfigResult({ turnsPerReward: n })).isOk(),
      ).toBe(true);
    expect(
      Object.keys(localStorage).filter((key) => key.includes(":raw-backup:")),
    ).toEqual(backups);
  });
  it("כשל גיבוי אינו דורס את מסמך המקור", async () => {
    const raw = JSON.stringify({
      ...profiles.getProfilesState(),
      schemaVersion: 2,
    });
    localStorage.setItem(PROFILES_KEY, raw);
    profiles._resetProfilesStateForTesting();
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(
      function (key, value) {
        if (key.includes(":raw-backup:")) throw new Error("quota");
        set.call(this, key, value);
      },
    );
    await manager.initializeConfig();
    expect(
      (await manager.updateConfigResult({ turnsPerReward: 8 })).isErr(),
    ).toBe(true);
    expect(localStorage.getItem(PROFILES_KEY)).toBe(raw);
  });
  it.each(["{broken", '{"schemaVersion":99,"valuable":true}'])(
    "משאיר raw פגום/עתידי: %s",
    async (raw) => {
      localStorage.setItem(PROFILES_KEY, raw);
      profiles._resetProfilesStateForTesting();
      await manager.initializeConfig();
      expect(profiles.getProfilesRecoveryError()).toBeDefined();
      expect(
        (await manager.updateConfigResult({ turnsPerReward: 3 })).isErr(),
      ).toBe(true);
      expect(localStorage.getItem(PROFILES_KEY)).toBe(raw);
    },
  );
  it("מחזיר כשל קריאה ואינו מפרסם מועמד", async () => {
    const before = manager.getAllConfig();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(
      (
        await manager.updateConfigResult({ turnsPerReward: 4 })
      )._unsafeUnwrapErr().kind,
    ).toBe("storage");
    expect(manager.getAllConfig()).toEqual(before);
  });
  it("שומר לפני החלפת פרופיל מאוחרת ללא חלון טעינת מדיה", async () => {
    const pending = manager.updateConfigResult({ turnsPerReward: 8 });
    profiles.createProfile({ name: "Second", boosterConfig: cfg() });
    expect((await pending)._unsafeUnwrap().turnsPerReward).toBe(8);
  });
  it("מפצה כתיבה חלקית בגבול האחסון", () => {
    localStorage.setItem("first", "before");
    localStorage.setItem("second", "before2");
    const set = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(
      function (key, value) {
        if (key === "second") throw new Error("quota");
        set.call(this, key, value);
      },
    );
    expect(
      writeStored([
        { key: "first", value: "after" },
        { key: "second", value: "after2" },
      ])._unsafeUnwrapErr().kind,
    ).toBe("storage");
    expect(localStorage.getItem("first")).toBe("before");
  });
  it("מבדיל הודעות שמירה ואינו משתמש בהודעת טעינת וידאו", () => {
    expect(settingsSaveErrorMessage({ kind: "conflict" })).toBe(
      language.settings.saveConflictError,
    );
    expect(settingsSaveErrorMessage({ kind: "storage" })).toBe(
      language.settings.saveStorageError,
    );
    expect(
      settingsSaveErrorMessage({ reason: "conflict", kind: "validation" }),
    ).toBe(language.settings.saveConflictError);
    expect(settingsSaveErrorMessage({ kind: "validation" })).toBe(
      language.settings.saveValidationError,
    );
  });
});
describe("שמירה אינה תלויה ב-Drive", () => {
  it("אינו טוען סרטונים בזמן אתחול או שמירה, גם כאשר Drive נכשל", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("{}", { status: 403 }));
    await manager.initializeConfig();
    expect(
      (
        await manager.updateConfigResult({
          rewardType: "video",
          video: { source: "google-drive" },
        })
      ).isOk(),
    ).toBe(true);
    expect(
      (await manager.updateConfigResult({ turnsPerReward: 4 })).isOk(),
    ).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("מנקה רשימת סרטונים כשמחליפים תיקייה או מקור", async () => {
    const video = {
      videos: [{ url: "https://example.test/old.mp4", mimeType: "video/mp4" }],
    };
    await manager.updateConfigResult({ rewardType: "video", video });
    const saved = await manager.updateConfigResult({
      video: {
        googleDriveFolderUrl: "https://drive.google.com/drive/folders/abc",
      },
    });
    expect(saved._unsafeUnwrap().video.videos).toEqual([]);
    await manager.updateConfigResult({ video });
    const changed = await manager.updateConfigResult({
      video: { source: "local" },
    });
    expect(changed._unsafeUnwrap().video.videos).toEqual([]);
  });
});

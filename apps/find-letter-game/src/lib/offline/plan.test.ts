import { describe, expect, it } from "vitest";
import { hebrewLettersProvider as provider } from "learn-booster-kit/content/hebrew-letters";
import { toBoardCard } from "../content/board-card";
import { gameCaches, isGameRoute, offlineBase } from "./cache";
import { audioPlan, audioSummary, feedbackUrls, speechUrl } from "./plan";

function deck(letters: string[], vowels: string[]) {
  return provider.generateDeck({ letters, vowels }, {}).map((item) => toBoardCard(provider, item));
}

describe("הכנה למשחק בלי רשת", () => {
  it("כוללת את כל היעדים והמשוב, בלי להוריד אותה הקלטה פעמיים", () => {
    const plan = audioPlan(deck(["ba", "ga"], ["patah", "kamatz", "none", "shva"]), true);
    expect(plan.cards).toBe(8);
    expect(plan.urls.sort()).toEqual(
      [
        ...Object.values(feedbackUrls()),
        ...["Ba.mp3", "Ga.mp3", "B.mp3", "G.mp3"].map(speechUrl),
      ].sort(),
    );
    const available = new Set(plan.urls);
    expect(audioSummary(plan, available).ready).toBe(true);
    available.delete(speechUrl("Ba.mp3"));
    expect(audioSummary(plan, available).missing).toHaveLength(2);
    expect(audioSummary(plan, available).ready).toBe(false);
  });

  it("מבחינה בין הקלטה שלא ירדה לצירוף שאין לו הקלטה", () => {
    const plan = audioPlan(deck(["a", "ba"], ["none", "hirik"]), true);
    expect(plan.unmapped).toEqual(["א"]);
    const state = audioSummary(plan, new Set(plan.urls));
    expect(state).toEqual({ feedback: 2, missing: [], ready: false });
  });

  it("בודקת את הבחירה החדשה גם כשבחירה אחרת כבר שמורה", () => {
    const cards = deck(["ba", "ga"], ["patah"]);
    const cached = new Set(audioPlan(cards, true).urls);
    expect(audioSummary(audioPlan(deck(["ba", "ga"], ["none"]), true), cached).ready).toBe(false);
    expect(audioSummary(audioPlan([], true), cached).ready).toBe(false);
    const silent = audioPlan(cards, false);
    expect(silent.urls).toEqual(Object.values(feedbackUrls()));
    expect(audioSummary(silent, cached).ready).toBe(true);
    cached.delete(feedbackUrls().error);
    expect(audioSummary(silent, cached)).toEqual({ feedback: 1, missing: [], ready: false });
  });

  it("מפרידה משחקים וגרסאות ומאפשרת רק ניווט למסכים מוכרים", () => {
    const PILOT_PATH = "/find-letter";
    const names = gameCaches(PILOT_PATH, "1");
    expect(names.shell).not.toBe(names.audio);
    expect(names.shell).not.toBe(gameCaches(PILOT_PATH, "2").shell);
    expect(names.audio).not.toBe(gameCaches(PILOT_PATH, "2").audio);
    expect(names.prefix).not.toBe(gameCaches("", "1").prefix);
    for (const route of ["", "play", "settings/", "assessment"])
      expect(isGameRoute(PILOT_PATH, PILOT_PATH + "/" + route)).toBe(true);
    for (const url of [
      "/",
      "/settings",
      "/select",
      "/find-letter",
      "/find-letter/v1/device",
      "/find-letter/play/extra",
      "/find-letter-other/",
    ])
      expect(isGameRoute(PILOT_PATH, url)).toBe(false);
  });

  it("פעילה בניסוי ובאתר המשחקים בלבד, עם מטמון נפרד לכל נתיב", () => {
    expect(["/find-letter", "/games/find-letter"].every(offlineBase)).toBe(true);
    expect(["", "/games", "/games/wordys", "/find-letter/"].some(offlineBase)).toBe(false);
    expect(gameCaches("/games/find-letter", "1").prefix).not.toBe(
      gameCaches("/find-letter", "1").prefix,
    );
    expect(isGameRoute("/games/find-letter", "/games/find-letter/play")).toBe(true);
    expect(isGameRoute("/games/find-letter", "/games/wordys/select")).toBe(false);
    expect(isGameRoute("/games/find-letter", "/v1/device")).toBe(false);
  });
});

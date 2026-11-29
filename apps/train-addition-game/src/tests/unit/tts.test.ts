// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { preloadAllAssets, speakBuildA, speakAddB, speakChooseAnswer, speakCorrect, speakWrong } from "../../lib/utils/tts";
import { language } from "../../lib/services/language";
import { DEFAULT_SETTINGS } from "../../lib/stores/settings-schema";
import { settingsHandle } from "../../lib/stores/settings.svelte";

// רק מנועי הקול והרשת מוחלפים. נגן הנכסים, ה-TTS והגדרות הקיט אמיתיים.
class TestUtterance {
  lang = "";
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}
const spoken: TestUtterance[] = [];
const speechSynthesis = {
  cancel: vi.fn(),
  speak: vi.fn((utterance: TestUtterance) => {
    spoken.push(utterance);
    queueMicrotask(() => utterance.onend?.());
  }),
};
const files = new Map<string, string>();
const storage = {
  getItem: (key: string) => files.get(key) ?? null,
  setItem: (key: string, value: string) => { files.set(key, value); },
  removeItem: (key: string) => { files.delete(key); },
};
const requestIdleCallback = vi.fn((callback: () => void) => { callback(); return 1; });
const fetchRecording = vi.fn(async () => ({ ok: false, arrayBuffer: async () => new ArrayBuffer(0) }));
const audioContext = vi.fn(function () {
  return { state: "running", resume: async () => {}, decodeAudioData: async () => ({}) };
});

beforeEach(() => {
  spoken.length = 0;
  vi.clearAllMocks();
  vi.stubGlobal("window", { localStorage: storage, speechSynthesis, requestIdleCallback,
    location: new URL("https://train-addition-game.pages.dev/") });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("SpeechSynthesisUtterance", TestUtterance);
  vi.stubGlobal("AudioContext", audioContext);
  vi.stubGlobal("fetch", fetchRecording);
  expect(settingsHandle.set(DEFAULT_SETTINGS, "general").isOk()).toBe(true);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const texts = () => spoken.map((utterance) => utterance.text);

describe("train addition existing TTS fallback without unpublished recordings", () => {
  it("keeps voice enabled and prevents preload scheduling, audio contexts and network requests", async () => {
    expect(DEFAULT_SETTINGS.voiceEnabled).toBe(true);
    expect(settingsHandle.get().voiceEnabled).toBe(true);
    preloadAllAssets(); preloadAllAssets();
    await Promise.resolve();
    expect(requestIdleCallback).not.toHaveBeenCalled();
    expect(audioContext).not.toHaveBeenCalled();
    expect(fetchRecording).not.toHaveBeenCalled();
  });

  it("keeps the instruction utterances and Web Speech language, rate and interruption", async () => {
    speakBuildA(3); speakAddB(2); speakChooseAnswer();
    await vi.waitFor(() => expect(texts()).toEqual([
      language.voice.put_3, language.voice.add_2, language.voice.how_many,
    ]));
    expect(spoken.every((utterance) => utterance.lang === "he-IL" && utterance.rate === 0.9)).toBe(true);
    expect(speechSynthesis.cancel).toHaveBeenCalledTimes(3);
    expect(fetchRecording).not.toHaveBeenCalled();
  });

  it("keeps the detailed question sequence", async () => {
    expect(settingsHandle.set({ detailedQuestion: true }, "general").isOk()).toBe(true);
    speakChooseAnswer(3, 2);
    await vi.waitFor(() => expect(texts()).toEqual([
      language.voice.how_many_is, language.voice.num_3, language.voice.plus, language.voice.num_2,
    ]));
    expect(fetchRecording).not.toHaveBeenCalled();
  });

  it("keeps every segment of the correct answer and resolves after speaking", async () => {
    await speakCorrect(3, 2);
    expect(texts()).toEqual([
      language.voice.correct, language.voice.num_3, language.voice.plus, language.voice.num_2,
      language.voice.equals, language.voice.num_5, language.voice.well_done,
    ]);
    expect(fetchRecording).not.toHaveBeenCalled();
    spoken.length = 0;
    await speakCorrect();
    expect(texts()).toEqual([language.voice.correct, language.voice.well_done]);
  });

  it("keeps wrong feedback and the optional detailed repeat", async () => {
    await speakWrong(3, 2);
    expect(texts()).toEqual([language.voice.wrong, language.voice.try_again]);
    expect(settingsHandle.set({ detailedQuestion: true }, "general").isOk()).toBe(true);
    spoken.length = 0;
    await speakWrong(3, 2);
    expect(texts()).toEqual([
      language.voice.wrong, language.voice.try_again, language.voice.how_many_is,
      language.voice.num_3, language.voice.trains_plus, language.voice.num_2,
    ]);
    expect(fetchRecording).not.toHaveBeenCalled();
  });

  it("keeps Fully as the first engine with the original sequence and completion delay", async () => {
    vi.useFakeTimers();
    const fully = { textToSpeech: vi.fn() };
    Object.assign(window, { fully });
    let resolved = false;
    const result = speakCorrect().then(() => { resolved = true; });
    expect(fully.textToSpeech).toHaveBeenNthCalledWith(1, language.voice.correct);
    await vi.advanceTimersByTimeAsync(800);
    expect(fully.textToSpeech).toHaveBeenNthCalledWith(2, language.voice.well_done);
    expect(resolved).toBe(false);
    await vi.advanceTimersByTimeAsync(800);
    await result;
    expect(resolved).toBe(true);
    expect(speechSynthesis.speak).not.toHaveBeenCalled();
    expect(fetchRecording).not.toHaveBeenCalled();
  });
});

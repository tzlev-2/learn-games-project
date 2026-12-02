import { afterEach, describe, expect, it, vi } from "vitest";
import {
  playAudioResult,
  playAudio,
  type AudioLike,
} from "../../src/lib/audio/sound";
import {
  speakTextResult,
  speakText,
  type UtteranceLike,
} from "../../src/lib/audio/tts";
afterEach(() => vi.useRealTimers());
describe("observable audio results and legacy adapters", () => {
  it("reports blocked play, playback failure and unavailable engine; legacy completes", async () => {
    const audio: AudioLike = {
      volume: 1,
      onended: null,
      onerror: null,
      play: () =>
        Promise.reject(new DOMException("blocked", "NotAllowedError")),
    };
    expect(
      (
        await playAudioResult("/sound.wav", { createAudio: () => audio })
      )._unsafeUnwrapErr().kind,
    ).toBe("blocked");
    // נבדק במסלול נפרד גם אירוע onerror מהאלמנט עצמו.
    const errorAudio = { ...audio, play: () => undefined };
    const failure = playAudioResult("/sound.wav", {
      createAudio: () => errorAudio,
    });
    (errorAudio.onerror as (event: unknown) => void)?.(new Error("decode"));
    expect((await failure)._unsafeUnwrapErr().kind).toBe("playback");
    await expect(
      playAudio("/bad", { createAudio: () => audio }),
    ).resolves.toBeUndefined();
    expect((await playAudioResult("/sound.wav"))._unsafeUnwrapErr().kind).toBe(
      "unavailable",
    );
  });
  it("settles once on timeout/cancel, clears handlers and pauses owned media", async () => {
    vi.useFakeTimers();
    const pause = vi.fn();
    const audio: AudioLike = {
      volume: 1,
      onended: null,
      onerror: null,
      play: () => undefined,
      pause,
    };
    const signal = new AbortController();
    const cancelled = playAudioResult("/sound", {
      createAudio: () => audio,
      signal: signal.signal,
    });
    signal.abort();
    expect((await cancelled)._unsafeUnwrapErr().kind).toBe("cancelled");
    expect(audio.onended).toBeNull();
    expect(pause).toHaveBeenCalledOnce();
    const timeout = playAudioResult("/sound", {
      createAudio: () => audio,
      timeoutMs: 100,
    });
    await vi.advanceTimersByTimeAsync(100);
    expect((await timeout)._unsafeUnwrapErr().kind).toBe("timeout");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("cancels the shared speech engine once per request and settles interrupted callers", async () => {
    const utterances: UtteranceLike[] = [];
    const env = {
      speechSynthesis: { speak: vi.fn(), cancel: vi.fn() },
      createUtterance() {
        const u: UtteranceLike = {
          lang: "",
          rate: 1,
          onend: null,
          onerror: null,
        };
        utterances.push(u);
        return u;
      },
    };
    const first = speakTextResult("first", { env });
    const second = speakTextResult("second", { env });
    const third = speakTextResult("third", { env });
    expect(env.speechSynthesis.cancel).toHaveBeenCalledTimes(3);
    expect((await first)._unsafeUnwrapErr().kind).toBe("cancelled");
    expect((await second)._unsafeUnwrapErr().kind).toBe("cancelled");
    utterances[2].onend?.({});
    expect((await third)._unsafeUnwrap()).toEqual({
      engine: "web-speech",
      reason: "ended",
    });
    expect(utterances[0].onend).toBeNull();
    expect(utterances[1].onend).toBeNull();
  });
  it("reports TTS failure, timeout and interruption without hanging prior requests", async () => {
    vi.useFakeTimers();
    const utterances: UtteranceLike[] = [];
    const env = {
      speechSynthesis: { speak: vi.fn(), cancel: vi.fn() },
      createUtterance() {
        const u: UtteranceLike = {
          lang: "",
          rate: 1,
          onend: null,
          onerror: null,
        };
        utterances.push(u);
        return u;
      },
    };
    const first = speakTextResult("first", { env });
    const second = speakTextResult("second", { env, timeoutMs: 100 });
    expect((await first)._unsafeUnwrapErr().kind).toBe("cancelled");
    await vi.advanceTimersByTimeAsync(100);
    expect((await second)._unsafeUnwrapErr().kind).toBe("timeout");
    const third = speakTextResult("third", { env });
    utterances[2].onerror?.("failure");
    expect((await third)._unsafeUnwrapErr().kind).toBe("playback");
    // קטיעה שהדפדפן מדווח עליה כ־onerror היא ביטול, לא תקלת השמעה.
    const interrupted = speakTextResult("fourth", { env });
    utterances[3].onerror?.({ error: "interrupted" } as never);
    expect((await interrupted)._unsafeUnwrapErr().kind).toBe("cancelled");
    expect(
      (await speakTextResult("none", { env: {} }))._unsafeUnwrapErr().kind,
    ).toBe("unavailable");
    await expect(speakText("none", { env: {} })).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });
});

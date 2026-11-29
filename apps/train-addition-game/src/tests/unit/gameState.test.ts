import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { gameState } from "../../lib/stores/game-state.svelte";
import { settingsHandle } from "../../lib/stores/settings.svelte";
import { DEFAULT_SETTINGS } from "../../lib/stores/settings-schema";
import { speakCorrect, speakWrong } from "../../lib/utils/tts";
import { playSuccess, playError } from "../../lib/utils/sound";

// גבול ה-IO של המחזק בלבד; מכונת המצבים והחלטת הפרס נשארות אמיתיות.
vi.mock("learn-booster-kit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("learn-booster-kit")>();
  const { readable } = await import("svelte/store");
  return { ...actual, boosterService: { config: readable({ turnsPerReward: 3 }) } };
});

// Mock sound and tts modules to prevent side effects
vi.mock("../../lib/utils/sound", () => ({
  playSuccess: vi.fn(),
  playError: vi.fn(),
  playClick: vi.fn(),
}));

vi.mock("../../lib/utils/tts", () => ({
  speakBuildA: vi.fn(),
  speakAddB: vi.fn(),
  speakChooseAnswer: vi.fn(),
  speakCorrect: vi.fn().mockResolvedValue(undefined),
  speakWrong: vi.fn().mockResolvedValue(undefined),
}));

describe("GameState Logic", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    expect(settingsHandle.set(DEFAULT_SETTINGS, "general").isOk()).toBe(true);
    gameState.reset();
    gameState.startRound();
  });

  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

  it("should initialize with a valid round", () => {
    expect(gameState.round.a).toBeGreaterThanOrEqual(1);
    expect(gameState.round.b).toBeGreaterThanOrEqual(1);
    expect(gameState.round.builtA).toBe(0);
    expect(gameState.round.addedB).toBe(0);
    expect(gameState.state).toBe("BUILD_A");
  });

  it("should increment builtA when adding a car to group A", () => {
    const initialA = gameState.round.builtA;
    gameState.addCar();
    expect(gameState.round.builtA).toBe(initialA + 1);
  });

  it("should transition to ADD_B when group A is full", () => {
    // Fill A
    const targetA = gameState.round.a;
    for (let i = 0; i < targetA; i++) {
      gameState.addCar();
    }
    expect(gameState.state).toBe("ADD_B");
  });

  it("should transition to CHOOSE_ANSWER when group B is full", () => {
    // Fill A
    const targetA = gameState.round.a;
    for (let i = 0; i < targetA; i++) {
      gameState.addCar();
    }

    // Fill B
    const targetB = gameState.round.b;
    for (let i = 0; i < targetB; i++) {
      gameState.addCar();
    }

    expect(gameState.state).toBe("CHOOSE_ANSWER");
  });

  it("should handle correct answer", async () => {
    // Setup state to CHOOSE_ANSWER
    const targetA = gameState.round.a;
    const targetB = gameState.round.b;
    for (let i = 0; i < targetA; i++) gameState.addCar();
    for (let i = 0; i < targetB; i++) gameState.addCar();

    const correctAnswer = targetA + targetB;
    await gameState.selectAnswer(correctAnswer);

    expect(gameState.state).toBe("LEVEL_END");
    expect(gameState.correctCount).toBe(1);
    expect(gameState.winsSinceLastReward).toBe(1);
    expect(playSuccess).toHaveBeenCalledOnce();
    expect(speakCorrect).toHaveBeenCalledWith(targetA, targetB);
  });

  it("should handle wrong answer", async () => {
    // Setup state to CHOOSE_ANSWER
    const targetA = gameState.round.a;
    const targetB = gameState.round.b;
    for (let i = 0; i < targetA; i++) gameState.addCar();
    for (let i = 0; i < targetB; i++) gameState.addCar();

    const wrongAnswer = targetA + targetB + 1; // Ensure wrong
    await gameState.selectAnswer(wrongAnswer);

    expect(gameState.state).toBe("FEEDBACK_WRONG");
    expect(gameState.round.wrongAttempts).toBe(1);
    expect(gameState.isOnCooldown).toBe(true);
    expect(playError).toHaveBeenCalledOnce();
    expect(speakWrong).toHaveBeenCalledWith(targetA, targetB);
    await vi.advanceTimersByTimeAsync(2000);
    expect(gameState.state).toBe("CHOOSE_ANSWER");
    expect(gameState.isOnCooldown).toBe(true);
    await gameState.selectAnswer(gameState.round.correct);
    expect(gameState.correctCount).toBe(0);
  });


  it("waits for the spoken feedback before resolving the reward transition", async () => {
    let finish!: () => void;
    vi.mocked(speakCorrect).mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
    gameState.state = "CHOOSE_ANSWER";
    gameState.winsSinceLastReward = 2;
    const answer = gameState.selectAnswer(gameState.round.correct);
    expect(gameState.state).toBe("FEEDBACK_CORRECT");
    finish();
    await answer;
    expect(gameState.state).toBe("REWARD_TIME");
    expect(gameState.winsSinceLastReward).toBe(3);
    gameState.completeReward();
    expect(gameState.winsSinceLastReward).toBe(0);
    expect(gameState.state).toBe("LEVEL_END");
  });

  it("resolves continuous completion when rewards are disabled", async () => {
    expect(settingsHandle.set({ gameMode: "continuous", boosterEnabled: false, voiceEnabled: false }, "general").isOk()).toBe(true);
    gameState.state = "CHOOSE_ANSWER";
    gameState.winsSinceLastReward = 2;
    await gameState.selectAnswer(gameState.round.correct);
    expect(gameState.state).toBe("NEXT_ROUND");
    expect(speakCorrect).not.toHaveBeenCalled();
    expect(gameState.winsSinceLastReward).toBe(3);
  });
});

import { type } from "arktype";
import type { GameSettingsDefinition } from "learn-booster-kit";
import { HEBREW_LETTERS_PROVIDER_ID } from "learn-booster-kit/content/hebrew-letters";
import {
  migrateSettings,
  FIND_LETTER_SETTINGS_VERSION,
} from "./settings-migration";

export const FindLetterSettingsSchema = type({
  schemaVersion: "6",
  gridSize: "'2x3' | '3x3' | '3x4' | '4x4'",
  autoSpeakOnNewRound: "boolean",
  voiceEnabled: "boolean",
  boosterEnabled: "boolean",
  contentProviderId: "string",
  contentSelections: { "[string]": { "[string]": "string[]" } },
  avoidSimilar: "boolean",
  cooldownMs: "number >= 0",
  questionsPerBoard: "number.integer >= 0",
  boardsPerSet: "number.integer >= 1",
});

export type FindLetterSettings = typeof FindLetterSettingsSchema.infer;
export type GridSize = FindLetterSettings["gridSize"];

export const DEFAULT_SETTINGS: FindLetterSettings = {
  schemaVersion: FIND_LETTER_SETTINGS_VERSION,
  gridSize: "3x4",
  autoSpeakOnNewRound: true,
  voiceEnabled: true,
  boosterEnabled: true,
  contentProviderId: HEBREW_LETTERS_PROVIDER_ID,
  contentSelections: {},
  avoidSimilar: true,
  cooldownMs: 2000,
  questionsPerBoard: 0,
  boardsPerSet: 1,
};

/** המיגרציה הקיימת קובעת את צורת v6; משלימים רק שדות חסרים. */
export function migrateLegacySettings(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  return { ...DEFAULT_SETTINGS, ...migrateSettings(raw) };
}

export const settingsDefinition = {
  gameId: "find-letter-game",
  defaults: DEFAULT_SETTINGS,
  schema: FindLetterSettingsSchema,
  currentVersion: FIND_LETTER_SETTINGS_VERSION,
  migrate: (data: unknown) => migrateSettings(data),
  legacyStorageKey: "find-letter-game-settings",
  migrateLegacy: migrateLegacySettings,
} satisfies GameSettingsDefinition<FindLetterSettings>;

import { type } from "arktype";
import type { GameSettingsDefinition } from "learn-booster-kit";

export const CURRENT_VERSION = 6;
const nonnegativeFiniteNumber = type("number >= 0").narrow(Number.isFinite);
export const TrainAdditionSettingsSchema = type({
  maxA: nonnegativeFiniteNumber,
  maxB: nonnegativeFiniteNumber,
  choicesCount: "2 | 3",
  cooldownMs: nonnegativeFiniteNumber,
  maxWrongAttempts: nonnegativeFiniteNumber,
  inputMode: "'tap' | 'drag' | 'both'",
  voiceEnabled: "boolean",
  gameMode: "'continuous' | 'manual_end'",
  boosterEnabled: "boolean",
  detailedQuestion: "boolean",
  resetCooldownOnTap: "boolean",
});
export type TeacherSettings = typeof TrainAdditionSettingsSchema.infer;

export const DEFAULT_SETTINGS: TeacherSettings = {
  maxA: 5,
  maxB: 4,
  choicesCount: 3,
  cooldownMs: 10000,
  maxWrongAttempts: 2,
  inputMode: "tap",
  voiceEnabled: true,
  gameMode: "manual_end",
  boosterEnabled: true,
  detailedQuestion: false,
  resetCooldownOnTap: false,
};

/** המרת המסמך הפרטי הישן, בלי לשנות ערכי false או אפס. */
export function migrateLegacySettings(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw;
  const fields = raw as Record<string, unknown>;
  const version = typeof fields.schemaVersion === "number" ? fields.schemaVersion : 0;
  return {
    maxA: fields.maxA ?? DEFAULT_SETTINGS.maxA,
    maxB: fields.maxB ?? DEFAULT_SETTINGS.maxB,
    choicesCount: fields.choicesCount ?? DEFAULT_SETTINGS.choicesCount,
    cooldownMs: version < 3 ? DEFAULT_SETTINGS.cooldownMs : fields.cooldownMs ?? DEFAULT_SETTINGS.cooldownMs,
    maxWrongAttempts: fields.maxWrongAttempts ?? DEFAULT_SETTINGS.maxWrongAttempts,
    inputMode: fields.inputMode ?? DEFAULT_SETTINGS.inputMode,
    voiceEnabled: fields.voiceEnabled ?? DEFAULT_SETTINGS.voiceEnabled,
    gameMode: version < 4 ? (fields.autoBoosterLoop ? "continuous" : "manual_end") : fields.gameMode ?? DEFAULT_SETTINGS.gameMode,
    boosterEnabled: fields.boosterEnabled ?? DEFAULT_SETTINGS.boosterEnabled,
    detailedQuestion: fields.detailedQuestion ?? DEFAULT_SETTINGS.detailedQuestion,
    resetCooldownOnTap: fields.resetCooldownOnTap ?? DEFAULT_SETTINGS.resetCooldownOnTap,
  };
}

/** הקיט מתקדם צעד אחד בכל קריאה; שדות המעבר נשמרים עד הצעד האחרון. */
export function migrateSettings(raw: unknown, oldVersion: number): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw;
  const fields = raw as Record<string, unknown>;
  const next = {
    ...fields,
    ...(oldVersion < 3 ? { cooldownMs: DEFAULT_SETTINGS.cooldownMs } : {}),
    ...(oldVersion === 3 ? { gameMode: fields.autoBoosterLoop ? "continuous" : "manual_end" } : {}),
  };
  return oldVersion === CURRENT_VERSION - 1
    ? migrateLegacySettings({ ...next, schemaVersion: CURRENT_VERSION })
    : next;
}

export const settingsDefinition = {
  gameId: "train-addition-game",
  defaults: DEFAULT_SETTINGS,
  schema: TrainAdditionSettingsSchema,
  currentVersion: CURRENT_VERSION,
  migrate: migrateSettings,
  legacyStorageKey: "train-addition-settings",
  migrateLegacy: migrateLegacySettings,
} satisfies GameSettingsDefinition<TeacherSettings>;

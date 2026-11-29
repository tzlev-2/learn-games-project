import { type } from "arktype";
import type { GameSettingsDefinition } from "learn-booster-kit";

export const CURRENT_VERSION = 1;

export const SortCardsSettingsSchema = type({
  contentPackId: "string",
  cardsPerRound: "number >= 0",
  cooldownMs: "number >= 0",
  resetCooldownOnTap: "boolean",
  shuffleCards: "boolean",
  shuffleRounds: "boolean",
  boosterEnabled: "boolean",
  gameMode: "'continuous' | 'manual_end'",
  voiceEnabled: "boolean",
});

export type TeacherSettings = typeof SortCardsSettingsSchema.infer;

export const DEFAULT_SETTINGS: TeacherSettings = {
  contentPackId: "animals-plants",
  cardsPerRound: 8,
  cooldownMs: 3000,
  resetCooldownOnTap: false,
  shuffleCards: true,
  shuffleRounds: false,
  boosterEnabled: true,
  gameMode: "manual_end",
  voiceEnabled: false,
};

/** משלים שדות חסרים בלבד, גם במסמך הישן ללא מספר גרסה. */
export function migrateLegacySettings(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return raw;
  const fields = raw as Record<string, unknown>;
  return {
    contentPackId: fields.contentPackId ?? DEFAULT_SETTINGS.contentPackId,
    cardsPerRound: fields.cardsPerRound ?? DEFAULT_SETTINGS.cardsPerRound,
    cooldownMs: fields.cooldownMs ?? DEFAULT_SETTINGS.cooldownMs,
    resetCooldownOnTap: fields.resetCooldownOnTap ?? DEFAULT_SETTINGS.resetCooldownOnTap,
    shuffleCards: fields.shuffleCards ?? DEFAULT_SETTINGS.shuffleCards,
    shuffleRounds: fields.shuffleRounds ?? DEFAULT_SETTINGS.shuffleRounds,
    boosterEnabled: fields.boosterEnabled ?? DEFAULT_SETTINGS.boosterEnabled,
    gameMode: fields.gameMode ?? DEFAULT_SETTINGS.gameMode,
    voiceEnabled: fields.voiceEnabled ?? DEFAULT_SETTINGS.voiceEnabled,
  };
}

export const settingsDefinition = {
  gameId: "sort-cards-game",
  defaults: DEFAULT_SETTINGS,
  schema: SortCardsSettingsSchema,
  currentVersion: CURRENT_VERSION,
  migrate: (data: unknown) => data,
  legacyStorageKey: "sort-cards-settings",
  migrateLegacy: migrateLegacySettings,
} satisfies GameSettingsDefinition<TeacherSettings>;

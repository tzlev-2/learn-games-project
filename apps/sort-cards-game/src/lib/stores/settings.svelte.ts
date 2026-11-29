import { defineGameSettings, type GameSettingsScope } from "learn-booster-kit";
import { CURRENT_VERSION, DEFAULT_SETTINGS, settingsDefinition } from "./settings-schema";
import type { TeacherSettings } from "./settings-schema";

export const settingsHandle = defineGameSettings(settingsDefinition);

/** חזית קריאה למשחק; השמירה נעשית רק בידית, עם שדה ותחום מפורשים. */
class SettingsStore {
  private value = $state.raw<TeacherSettings>({ ...DEFAULT_SETTINGS });

  constructor() {
    // המינוי נקרא מיד לפני init ואינו כותב חזרה אל האחסון.
    settingsHandle.subscribe((value) => { this.value = value; });
  }

  get contentPackId() { return this.value.contentPackId; }
  get cardsPerRound() { return this.value.cardsPerRound; }
  get cooldownMs() { return this.value.cooldownMs; }
  get resetCooldownOnTap() { return this.value.resetCooldownOnTap; }
  get shuffleCards() { return this.value.shuffleCards; }
  get shuffleRounds() { return this.value.shuffleRounds; }
  get boosterEnabled() { return this.value.boosterEnabled; }
  get gameMode() { return this.value.gameMode; }
  get voiceEnabled() { return this.value.voiceEnabled; }

  toJSON(): TeacherSettings & { schemaVersion: number } {
    return { schemaVersion: CURRENT_VERSION, ...settingsHandle.get() };
  }

  /** איפוס בתחום הנבחר; אינו מעתיק דריסות אל הכללי. */
  reset(scope: GameSettingsScope) {
    return settingsHandle.set(DEFAULT_SETTINGS, scope);
  }
}

export const settings = new SettingsStore();

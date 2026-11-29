import { defineGameSettings, type GameSettingsHandle, type GameSettingsScope } from "learn-booster-kit";
import { CURRENT_VERSION, DEFAULT_SETTINGS, settingsDefinition, type TeacherSettings } from "./settings-schema";

export const settingsHandle = defineGameSettings(settingsDefinition);

/** חזית קריאה ריאקטיבית למשחק; רק הידית שומרת באחסון. */
export class SettingsStore {
  private value = $state.raw<TeacherSettings>({ ...DEFAULT_SETTINGS });
  private unsubscribe: () => void;

  constructor(private handle: GameSettingsHandle<TeacherSettings> = settingsHandle) {
    // המינוי מספק מיד את הערכים שעברו הידרציה, לפני init של המחזק.
    this.unsubscribe = handle.subscribe((value) => { this.value = value; });
  }

  get maxA() { return this.value.maxA; }
  get maxB() { return this.value.maxB; }
  get choicesCount() { return this.value.choicesCount; }
  get cooldownMs() { return this.value.cooldownMs; }
  get maxWrongAttempts() { return this.value.maxWrongAttempts; }
  get inputMode() { return this.value.inputMode; }
  get voiceEnabled() { return this.value.voiceEnabled; }
  get gameMode() { return this.value.gameMode; }
  get boosterEnabled() { return this.value.boosterEnabled; }
  get detailedQuestion() { return this.value.detailedQuestion; }
  get resetCooldownOnTap() { return this.value.resetCooldownOnTap; }

  set(patch: Partial<TeacherSettings>, scope: GameSettingsScope) {
    return this.handle.set(patch, scope);
  }

  toJSON(): TeacherSettings & { schemaVersion: number } {
    return { schemaVersion: CURRENT_VERSION, ...this.handle.get() };
  }

  reset(scope: GameSettingsScope) { return this.handle.set(DEFAULT_SETTINGS, scope); }
  destroy() { this.unsubscribe(); }
}

export const settings = new SettingsStore();

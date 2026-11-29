import {
  defineGameSettings,
  type GameSettingsScope,
  type ProviderSelection,
  type ValidationError,
} from "learn-booster-kit";
import { findLetterContent } from "../content/game-content";
import {
  DEFAULT_SETTINGS,
  settingsDefinition,
  type FindLetterSettings,
  type GridSize,
} from "./settings-schema";

export { DEFAULT_SETTINGS } from "./settings-schema";
export type { FindLetterSettings, GridSize } from "./settings-schema";

export const settingsHandle = defineGameSettings(settingsDefinition);
// הידית טוענת וממגרת סינכרונית, לפני אתחול המחזק וללא כתיבת ברירות מחדל מה-store.
let effective = $state(settingsHandle.get());
export const settingsSaveStatus = $state<{ error: ValidationError | null }>({
  error: null,
});
settingsHandle.subscribe((value) => {
  effective = value;
});

/** כתיבה עם תחום מפורש ותוצאה זמינה לממשק. */
export function setSettings(
  patch: Partial<FindLetterSettings>,
  scope: GameSettingsScope,
) {
  // השדות ב-UI עשויים להיות proxies; המסמך כאן מכיל נתונים בלבד, ללא toJSON.
  const result = settingsHandle.set($state.snapshot(patch), scope);
  settingsSaveStatus.error = result.isErr() ? result.error : null;
  return result;
}

/** ממשק התאימות של המשחק: השמה לשדה בודד נשמרת בכללית, ללא effect או העתקת דריסות. */
export const settings = {
  get schemaVersion() {
    return effective.schemaVersion;
  },
  set schemaVersion(value: FindLetterSettings["schemaVersion"]) {
    setSettings({ schemaVersion: value }, "general");
  },
  get gridSize() {
    return effective.gridSize;
  },
  set gridSize(value: FindLetterSettings["gridSize"]) {
    setSettings({ gridSize: value }, "general");
  },
  get autoSpeakOnNewRound() {
    return effective.autoSpeakOnNewRound;
  },
  set autoSpeakOnNewRound(value: FindLetterSettings["autoSpeakOnNewRound"]) {
    setSettings({ autoSpeakOnNewRound: value }, "general");
  },
  get voiceEnabled() {
    return effective.voiceEnabled;
  },
  set voiceEnabled(value: FindLetterSettings["voiceEnabled"]) {
    setSettings({ voiceEnabled: value }, "general");
  },
  get boosterEnabled() {
    return effective.boosterEnabled;
  },
  set boosterEnabled(value: FindLetterSettings["boosterEnabled"]) {
    setSettings({ boosterEnabled: value }, "general");
  },
  get contentProviderId() {
    return effective.contentProviderId;
  },
  set contentProviderId(value: FindLetterSettings["contentProviderId"]) {
    setSettings({ contentProviderId: value }, "general");
  },
  get contentSelections() {
    return effective.contentSelections;
  },
  set contentSelections(value: FindLetterSettings["contentSelections"]) {
    setSettings({ contentSelections: value }, "general");
  },
  get avoidSimilar() {
    return effective.avoidSimilar;
  },
  set avoidSimilar(value: FindLetterSettings["avoidSimilar"]) {
    setSettings({ avoidSimilar: value }, "general");
  },
  get cooldownMs() {
    return effective.cooldownMs;
  },
  set cooldownMs(value: FindLetterSettings["cooldownMs"]) {
    setSettings({ cooldownMs: value }, "general");
  },
  get questionsPerBoard() {
    return effective.questionsPerBoard;
  },
  set questionsPerBoard(value: FindLetterSettings["questionsPerBoard"]) {
    setSettings({ questionsPerBoard: value }, "general");
  },
  get boardsPerSet() {
    return effective.boardsPerSet;
  },
  set boardsPerSet(value: FindLetterSettings["boardsPerSet"]) {
    setSettings({ boardsPerSet: value }, "general");
  },
  get totalCellsInGrid(): number {
    return gridCellCount(this.gridSize);
  },
  get effectiveQuestionsPerBoard(): number {
    return this.questionsPerBoard <= 0
      ? this.totalCellsInGrid
      : Math.min(this.questionsPerBoard, this.totalCellsInGrid);
  },
  get totalQuestionsPerSet(): number {
    return this.effectiveQuestionsPerBoard * Math.max(1, this.boardsPerSet);
  },
};

/** מסמך נתונים בלבד, ללא proxies, getters מחושבים או פונקציות. */
export function dataSnapshot(): FindLetterSettings {
  return JSON.parse(JSON.stringify(effective));
}

/** איפוס בתחום שנבחר, בלי להעתיק ערכים אפקטיביים לכללי. */
export function resetSettings(scope: GameSettingsScope) {
  return setSettings(DEFAULT_SETTINGS, scope);
}

export function gridDims(size: GridSize) {
  const [rows, cols] = size.split("x").map(Number);
  return { rows, cols };
}
export function gridCellCount(size: GridSize) {
  const { rows, cols } = gridDims(size);
  return rows * cols;
}
export function gridColumns(size: GridSize) {
  return gridDims(size).cols;
}
export function gridRows(size: GridSize) {
  return gridDims(size).rows;
}

/** ה-Provider הנוכחי (מזהה לא מוכר נופל לברירת המחדל הקיימת). */
export function currentProvider() {
  return findLetterContent.getProvider(settings.contentProviderId);
}
export function currentSelection(): ProviderSelection {
  const provider = currentProvider();
  return (
    settings.contentSelections[provider.id] ?? provider.getDefaultSelection()
  );
}
export function updateSelection(
  selection: ProviderSelection,
  scope: GameSettingsScope,
) {
  const source =
    scope === "general" ? settingsHandle.getGeneral() : settingsHandle.get();
  const provider = findLetterContent.getProvider(source.contentProviderId);
  return setSettings(
    {
      contentSelections: {
        ...source.contentSelections,
        [provider.id]: selection,
      },
    },
    scope,
  );
}
export function currentProviderSettings(): unknown {
  return currentProvider().getDefaultSettings?.() ?? {};
}

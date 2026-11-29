/**
 * טיפוסים ראשיים של משחק רכבת החיבור
 */

// סטייטים אפשריים למשחק
export type GameState =
  | "INIT"
  | "BUILD_A"
  | "ADD_B"
  | "CHOOSE_ANSWER"
  | "FEEDBACK_CORRECT"
  | "FEEDBACK_WRONG"
  | "ASSIST_OVERLAY"
  | "NEXT_ROUND"
  | "LEVEL_END"
  | "REWARD_TIME";

// נתוני סיבוב נוכחי
export interface RoundData {
  a: number; // מספר קרונות ראשוניים
  b: number; // מספר קרונות להוספה
  correct: number; // התשובה הנכונה
  choices: number[]; // 3 אפשרויות תשובה
  builtA: number; // כמה קרונות A נבנו
  addedB: number; // כמה קרונות B נוספו
  wrongAttempts: number; // מספר טעויות בסיבוב
}

// הסכמה היא מקור האמת לטיפוס ולברירות המחדל.
export type { TeacherSettings } from "./stores/settings-schema";
export { DEFAULT_SETTINGS } from "./stores/settings-schema";

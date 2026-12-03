import {
  boosterService,
  type BoosterServiceInitialized,
} from "learn-booster-kit";

let initialization: Promise<BoosterServiceInitialized> | undefined;

/** כל המסכים ממתינים לאותו אתחול, גם כשהמחזק כבוי בהגדרות המשחק. */
export function initializeBooster(): Promise<BoosterServiceInitialized> {
  return (initialization ??= boosterService.init("find-letter-game"));
}

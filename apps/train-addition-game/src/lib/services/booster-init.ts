import { boosterService, type BoosterServiceInitialized } from "learn-booster-kit";
import { settingsHandle } from "../stores/settings.svelte";

let initialization: Promise<BoosterServiceInitialized> | undefined;

/** הידרציה לפני אתחול משותף לכל המסכים, גם כשהמחזק כבוי במשחק. */
export function initializeBooster(): Promise<BoosterServiceInitialized> {
  settingsHandle.get();
  return (initialization ??= boosterService.init("train-addition-game"));
}

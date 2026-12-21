import { boosterService, type BoosterServiceInitialized } from 'learn-booster-kit';
import { settingsHandle } from '../stores/settings.svelte';

let initialization: Promise<BoosterServiceInitialized> | undefined;

/** הידרציה ואתחול משותף לכל המסכים, גם כשהמחזק כבוי בהגדרות המשחק. */
export function initializeBooster(): Promise<BoosterServiceInitialized> {
	if (settingsHandle.failure) return Promise.reject(settingsHandle.failure);
	settingsHandle.get();
	return (initialization ??= boosterService.init());
}

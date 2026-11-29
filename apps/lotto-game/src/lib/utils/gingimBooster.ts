import { boosterService } from 'learn-booster-kit';
import { initializeBooster } from '$lib/services/booster-init';

export function initBooster() {
	if (typeof window === 'undefined') return;
	return initializeBooster().catch((error) => console.error('Failed to init booster:', error));
}

export async function triggerReward() {
	try {
		await boosterService.triggerReward();
	} catch (e) {
		console.error('Error triggering reward:', e);
	}
}

export function cleanupBooster() {
	// BoosterService is a singleton and manages its own state
}

import type { Shelf } from '$lib/types';
import { shelvesStore } from '$lib/stores/shelves.svelte';
import { device } from './device.svelte';

/**
 * המדפים שהתלמיד רואה. במכשיר מחובר אלה המדפים המוכנים שהמורה לא הסתיר, ולא העריכה המקומית.
 * כל עוד לא ידוע אם המכשיר מחובר ומה הוסתר אין תשובה, כדי שמדף מוסתר לא יופיע לרגע בטעינה.
 */
export function studentShelves(): Shelf[] | undefined {
	if (!device.loaded) return undefined;
	if (!device.connected) return shelvesStore.shelves;
	return device.collections && device.shelves;
}

import { onDestroy } from 'svelte';
import { useNavigation } from '$lib/navigation/navigation-context';
import { assignedPath, device } from './device.svelte';

/** פתיחת תרגול בלחיצה אחת. לחיצות נוספות בזמן ההכנה אינן פותחות תרגול אחר. */
export function createPracticeStart(back?: () => string) {
	const navigation = useNavigation();
	let starting = $state<string | null>(null);
	let failed = $state(false);
	let preparing = false;

	// יציאה מהמסך לפני שהקבצים הגיעו מבטלת את הפתיחה.
	onDestroy(() => {
		if (preparing) device.stopPractice();
	});

	async function start(id: string) {
		if (starting) return;
		starting = id;
		failed = false;
		preparing = true;
		const ready = await device.prepare(id, back?.());
		preparing = false;
		if (ready && (await navigation.go(assignedPath)).isErr()) {
			device.stopPractice();
			failed = true;
		}
		starting = null;
	}

	return {
		get starting() {
			return starting;
		},
		get failed() {
			return failed;
		},
		start
	};
}

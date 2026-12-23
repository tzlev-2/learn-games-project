import type { Collection } from 'platform-client';
import { defaultId, defaultShelves } from 'learning-platform/defaults';
import type { Shelf } from '$lib/types';
import { getCardAudioUrl, getCardImageUrl } from '$lib/services/assets';
import { isSaved, loadFile } from '$lib/services/media-cache';

/** המדפים המוכרים, עם הקופסאות שהמורה לא הסתיר מהתלמיד. */
export function visibleShelves(collections: readonly Collection[]): Shelf[] {
	const visible = new Set(collections.map(({ id }) => id));
	return defaultShelves
		.map((shelf) => ({
			...shelf,
			boxes: shelf.boxes.filter((box) => visible.has(defaultId(box.id)))
		}))
		.filter((shelf) => shelf.boxes.length > 0);
}

function files({ data }: Collection) {
	return data.items.flatMap((item) => {
		if (item.type !== 'word') return [];
		const sources = {
			image: getCardImageUrl(item.id),
			audio: getCardAudioUrl(item.id, item.text)
		};
		return (['image', 'audio'] as const).flatMap((kind) => {
			const url = sources[kind];
			return url ? [{ itemId: item.id, kind, url }] : [];
		});
	});
}

/** קובץ שלא הגיע בזמן אינו חוסם תרגול. בלי תמונה יש כפתור השמעה, ובלי הקלטה המילה מוקראת. */
export async function defaultAssets(
	collection: Collection,
	limit = 8000
): Promise<Collection['assets']> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), limit);
	const assets = await Promise.all(
		files(collection).map(async ({ url, kind, itemId }) => {
			const file = await loadFile(url, kind, controller.signal);
			if (!file) return [];
			// המקור מחזיר לחלק מההקלטות סוג קובץ שלא כל דפדפן מנגן.
			const blob = kind === 'audio' ? file.slice(0, file.size, 'audio/wav') : file;
			return [{ itemId, kind, blob, size: blob.size }];
		})
	);
	clearTimeout(timer);
	return assets.flat();
}

/**
 * שמירה ברקע לתרגול ללא רשת. מחזיר אמת רק כשכל הקבצים נמצאים במכשיר.
 * אחרי שלושה כשלים עוצרים, כדי לא להוריד שוב ושוב כשהמקור חסום או האחסון מלא.
 */
export async function saveDefaults(
	collections: readonly Collection[],
	signal: AbortSignal
): Promise<boolean> {
	let failures = 0;
	for (const { url, kind } of collections.flatMap(files)) {
		if (await isSaved(url)) continue;
		if (signal.aborted || failures === 3) return false;
		await loadFile(url, kind, signal);
		if (!(await isSaved(url))) failures++;
	}
	return failures === 0;
}

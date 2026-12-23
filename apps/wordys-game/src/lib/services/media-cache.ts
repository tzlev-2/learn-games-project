// תמונה שהוחלפה באותו שם מגיעה למכשיר רק אחרי קידום המספר. להקלטות יש גרסה בכתובת.
const cacheName = 'wordys-default-media-v1';

async function find(url: string) {
	try {
		return await globalThis.caches?.match(url, { cacheName });
	} catch {
		return undefined;
	}
}

export const isSaved = async (url: string) => !!(await find(url));

/** קובץ ציבורי שכבר נשמר במכשיר, בלי פנייה לרשת. */
export async function savedFile(url: string): Promise<Blob | undefined> {
	try {
		return await (await find(url))?.blob();
	} catch {
		return undefined;
	}
}

/** מעדיף את העותק השמור. דף חסימה של ספק הסינון אינו נשמר במקום הקובץ. */
export async function loadFile(
	url: string,
	kind: 'image' | 'audio',
	signal: AbortSignal
): Promise<Blob | undefined> {
	const saved = await savedFile(url);
	if (saved) return saved;
	try {
		const reply = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
		if (!reply.ok || !reply.headers.get('content-type')?.startsWith(kind + '/')) return undefined;
		const file = await reply.blob();
		// אחסון מלא או חסום אינו מונע תרגול כל עוד יש רשת.
		await globalThis.caches
			?.open(cacheName)
			.then((cache) => cache.put(url, new Response(file)))
			.catch(() => undefined);
		return file;
	} catch {
		return undefined;
	}
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Collection } from 'platform-client';
import { defaultCollections, defaultMedia, defaultShelves } from 'learning-platform/defaults';
import { getCardAudioUrl, getCardImageUrl } from '$lib/services/assets';
import { savedFile } from '$lib/services/media-cache';
import { defaultAssets, saveDefaults, visibleShelves } from './default-practice';

const all: Collection[] = defaultCollections.map((ready) => ({ ...ready, assets: [] }));
const sweets = all.slice(0, 1);
const active = () => new AbortController().signal;

/** מאגר דפדפן בזיכרון, עם מקור רשת שאפשר לחסום או להחליף. */
const saved = new Map<string, Response>();
const network = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
function serve(url: string) {
	const type = url.includes('/cards/') ? 'image/jpeg' : 'audio/vnd.wave';
	return new Response(url, { headers: { 'content-type': type } });
}
beforeEach(() => {
	saved.clear();
	network.mockReset().mockImplementation(async (url) => serve(url));
	vi.stubGlobal('fetch', network);
	vi.stubGlobal('caches', {
		match: async (url: string) => saved.get(url)?.clone(),
		open: async () => ({ put: async (url: string, file: Response) => void saved.set(url, file) })
	});
});
afterEach(() => vi.unstubAllGlobals());

describe('האוספים המוכנים במכשיר מחובר', () => {
	it('אזור המורה והמשחק מציגים אותה תמונה ומשמיעים אותה הקלטה', () => {
		for (const { boxes } of defaultShelves) {
			for (const { id, word } of boxes.flatMap((box) => box.cards)) {
				const { image = '', audio } = defaultMedia(id);
				expect([image, audio]).toEqual([getCardImageUrl(id), getCardAudioUrl(id, word)]);
			}
		}
	});

	it('מדף מציג רק קופסאות גלויות, ומדף שהוסתר כולו אינו מופיע', () => {
		expect(visibleShelves(all)).toEqual(defaultShelves);
		const [food, ...others] = defaultShelves;
		const concealed = new Set(food.boxes.map((box) => 'default-' + box.id));
		expect(visibleShelves(all.filter(({ id }) => !concealed.has(id)))).toEqual(others);
		expect(visibleShelves(all.slice(1))[0].boxes).toEqual(food.boxes.slice(1));
		expect(visibleShelves([])).toEqual([]);
	});

	it('מכין תמונה והקלטה לכל מילה, ובתרגול הבא אינו פונה לרשת', async () => {
		const [candy] = sweets;
		const assets = await defaultAssets(candy);
		expect(assets).toHaveLength(candy.data.items.length * 2);
		for (const { kind, blob, size } of assets) {
			expect(blob.type).toBe(kind === 'audio' ? 'audio/wav' : 'image/jpeg');
			expect(size).toBe(blob.size);
		}
		for (const [, init] of network.mock.calls)
			expect(init).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
		network.mockClear();
		expect(await defaultAssets(candy)).toHaveLength(assets.length);
		expect(network).not.toHaveBeenCalled();
	});

	it('דף חסימה, קובץ חסר ומקור שאינו עונה אינם חוסמים תרגול ואינם נשמרים', async () => {
		const [candy] = sweets;
		const [{ id }] = candy.data.items;
		network.mockImplementation(async (url, init) => {
			if (url === getCardImageUrl(id))
				return new Response('<html>', { headers: { 'content-type': 'text/html' } });
			if (url.includes('/cards/')) return new Response(null, { status: 404 });
			if (url.includes('/' + id + '.'))
				return new Promise((_, reject) =>
					init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
				);
			return serve(url);
		});
		const assets = await defaultAssets(candy, 20);
		expect(assets.map(({ itemId, kind }) => [itemId, kind])).toEqual(
			candy.data.items.slice(1).map((item) => [item.id, 'audio'])
		);
		expect(saved.size).toBe(assets.length);
	});

	it('בלי מאגר דפדפן הקבצים עדיין מגיעים מהרשת', async () => {
		vi.stubGlobal('caches', undefined);
		expect(await defaultAssets(sweets[0])).not.toHaveLength(0);
		expect(await savedFile(getCardImageUrl('cake'))).toBeUndefined();
		expect(await saveDefaults(sweets, active())).toBe(false);
	});

	it('שומר כל קובץ פעם אחת, ועוצר בביטול או אחרי שלושה כשלים', async () => {
		network.mockResolvedValue(new Response(null, { status: 503 }));
		expect(await saveDefaults(all, active())).toBe(false);
		expect(network).toHaveBeenCalledTimes(3);
		expect(await saveDefaults(all, AbortSignal.abort())).toBe(false);
		expect(network).toHaveBeenCalledTimes(3);
		network.mockClear().mockImplementation(async (url) => serve(url));
		expect(await saveDefaults(all, active())).toBe(true);
		expect(network).toHaveBeenCalledTimes(saved.size);
		expect(saved.size).toBe(43 + 112);
		expect(await saveDefaults(all, active())).toBe(true);
		expect(network).toHaveBeenCalledTimes(saved.size);
	});
});

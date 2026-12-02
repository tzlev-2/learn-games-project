import rawManifest from '$lib/data/available-assets.json';
import { defaultShelves } from '$lib/data/words';
import { decodeManifest } from '$lib/content/assets-model';
import { cardImageStore, type CardImageState } from './card-images.svelte';
import type { Card } from '$lib/types';

const baseUrl = 'https://static.wordys-game.tzlev.ovh';
export const assetsManifest = decodeManifest(rawManifest);
const originalWords = new Map(
	defaultShelves.flatMap((shelf) =>
		shelf.boxes.flatMap((box) => box.cards.map((card) => [card.id, card.word] as const))
	)
);

export function getAssetUrl(path: string): string {
	if (!path) return '';
	if (/^(https?|blob|data):/.test(path)) return path;
	return `${baseUrl}/${path.replace(/^\//, '')}`;
}
/** סמל ממשק בלבד; אינו תמונת כרטיס ואינו מקנה כשירות לתרגול. */
export const missingImageUrl = getAssetUrl('ui/missing-image.png');
/** מועמד CDN בלבד. אין fallback לאיור של אובייקט אחר. */
export function getCardImageUrl(cardId: string): string {
	return cardId !== 'placeholder_temp' &&
		assetsManifest.isOk() &&
		assetsManifest.value.assets.images.files.includes(`${cardId}.png`)
		? getAssetUrl(`cards/${cardId}.png`)
		: '';
}
export function getCardImageState(card: Pick<Card, 'id'>): CardImageState {
	if (assetsManifest.isErr())
		return { status: 'error', kind: 'manifest', reason: 'validation', revision: 0 };
	return cardImageStore.state(card.id);
}
export function ensureCardImage(card: Pick<Card, 'id'>): Promise<CardImageState> {
	if (assetsManifest.isErr()) return Promise.resolve(getCardImageState(card));
	return cardImageStore.ensure(card.id, getCardImageUrl(card.id) || null);
}
export function ensureCardImages(cards: readonly Pick<Card, 'id'>[]) {
	return Promise.all(cards.map(ensureCardImage));
}
export function isCardImageReady(card: Pick<Card, 'id'>): boolean {
	return getCardImageState(card).status === 'ready';
}
/** Getter תאימות; יש להקדים ensure ב-effect או בהכנת סבב. */
export function getCardImage(card: Pick<Card, 'id'>): string {
	const current = getCardImageState(card);
	return current.status === 'ready' ? current.url : '';
}
/** הקלטה שייכת למילת המקור; מילה ערוכה עוברת ל-TTS. */
export function getCardAudioUrl(cardId: string, word?: string): string | null {
	if (word !== undefined && originalWords.get(cardId) !== word) return null;
	if (assetsManifest.isErr()) return null;
	const file = [`${cardId}.wav`, `${cardId}.mp3`].find((name) =>
		assetsManifest.value.assets.audio.files.includes(name)
	);
	return file ? getAssetUrl(`audio/${file}`) : null;
}
// אלמנטים שמחזיקים את הקבצים בזיכרון המדיה של הדפדפן; ההשמעה עצמה יוצרת אלמנט חדש
// ומקבלת את הקובץ מהזיכרון, בלי לחכות לרשת. מוגבל כדי לא לצבור בלי סוף.
const preloadedAudio = new Map<string, HTMLAudioElement>();
const MAX_PRELOADED_AUDIO = 200;
export const UI_SOUND_PATHS = ['ui_sounds/success.mp3', 'ui_sounds/error.wav'] as const;

/** טעינה מראש של צלילי המשוב והקלטות המילים של הסבב; לא חוסמת ולא מדווחת כשל. */
export function preloadSessionAudio(cards: readonly Pick<Card, 'id' | 'word'>[]): string[] {
	if (typeof Audio === 'undefined') return [];
	const urls = [
		...UI_SOUND_PATHS.map((path) => getAssetUrl(path)),
		...cards.map((card) => getCardAudioUrl(card.id, card.word))
	].filter((url): url is string => !!url && !preloadedAudio.has(url));
	for (const url of urls) {
		const audio = new Audio();
		audio.preload = 'auto';
		audio.src = url;
		audio.load();
		preloadedAudio.set(url, audio);
	}
	while (preloadedAudio.size > MAX_PRELOADED_AUDIO) {
		const oldest = preloadedAudio.keys().next().value;
		if (oldest === undefined) break;
		preloadedAudio.get(oldest)?.removeAttribute('src');
		preloadedAudio.delete(oldest);
	}
	return urls;
}
export function preloadCards(cardIds: string[]) {
	if (typeof window !== 'undefined') return ensureCardImages(cardIds.map((id) => ({ id })));
}
export function preloadAllAssets() {
	if (typeof window === 'undefined' || assetsManifest.isErr()) return;
	return ensureCardImages(
		defaultShelves.flatMap((shelf) => shelf.boxes.flatMap((box) => box.cards))
	);
}

import manifest from '$lib/data/available-assets.json';
import { cardImageStore } from '$lib/services/card-images.svelte';
import type { Card } from '$lib/types';

// קונפיגורציה שניתן לשנות בעתיד בקלות
const STORAGE_CONFIG = {
	provider: 'cloudflare_r2',
	baseUrl: 'https://static.tzlev.ovh/apps/learn-games/wordys-game',
	localFallback: '/static'
};

// Type definitions based on the JSON structure
type AssetsManifest = typeof manifest;

/**
 * בודק האם קובץ קיים במניפסט הנכסים
 */
function isAssetAvailable(path: string): boolean {
	// נרמול הנתיב לבדיקה (הסרת סלאש בהתחלה)
	const cleanPath = path.startsWith('/') ? path.slice(1) : path;

	// בדיקה ברשימות השונות
	if (manifest.assets.audio.files.includes(cleanPath.replace('audio/', ''))) return true;
	if (manifest.assets.images.files.includes(cleanPath.replace('cards/', ''))) return true;
	if (manifest.assets.ui_sounds.files.includes(cleanPath.replace('ui_sounds/', ''))) return true;

	return false;
}

/**
 * מחזיר את ה-URL המלא עבור נכס.
 * כעת מבצע בדיקה האם הנכס קיים ברשימה המוכרת.
 */
export function getAssetUrl(path: string): string {
	if (!path) return '';
	// תמונות לוקאליות (blob:/data:) ותמונות חיצוניות (http(s):) — להחזיר כמו שהן.
	if (/^(https?|blob|data):/.test(path)) return path;

	const cleanPath = path.startsWith('/') ? path.slice(1) : path;

	// בדיקה האם הנכס קיים במניפסט (אופציונלי - כרגע רק מחזיר URL)
	// אם נרצה בעתיד להחזיר נתיב לתמונת ברירת מחדל כשלא קיים, זה המקום.

	return `${STORAGE_CONFIG.baseUrl}/${cleanPath}`;
}

/**
 * מחזיר URL לתמונת כרטיס לפי מזהה הכרטיס.
 * בודק האם התמונה קיימת ב-manifest של ה-CDN, ואם לא - מחזיר תמונת ברירת מחדל.
 *
 * הערה: לא בודק תמונות מותאמות מ-IndexedDB. לשם כך השתמש ב-`getCardImage(card)`.
 */
export function getCardImageUrl(cardId: string): string {
	const fileName = `${cardId}.png`;
	const exists = manifest.assets.images.files.includes(fileName);

	if (exists) {
		return `${STORAGE_CONFIG.baseUrl}/cards/${fileName}`;
	}

	return `${STORAGE_CONFIG.baseUrl}/cards/placeholder_temp.png`;
}

/**
 * מחזיר URL לתמונת כרטיס — מעדיף תמונה מותאמת מ-IndexedDB, אחרת נופל ל-CDN.
 *
 * **תגובתי**: אם התמונה המותאמת עוד לא נטענה מ-IDB, יוחזר ה-URL מה-CDN באופן זמני.
 * כשהטעינה תסתיים, ה-cache יתעדכן וכל קומפוננטה שקראה לפונקציה תרונדר מחדש עם blob: URL.
 */
export function getCardImage(card: Pick<Card, 'id'>): string {
	const customUrl = cardImageStore.get(card.id);
	if (customUrl) return customUrl;
	return getCardImageUrl(card.id);
}

/**
 * מחזיר URL לקובץ שמע של כרטיס אם קיים, אחרת מחזיר null.
 * תומך ב-wav ו-mp3 (עדיפות ל-wav).
 */
export function getCardAudioUrl(cardId: string): string | null {
	const wavName = `${cardId}.wav`;
	const mp3Name = `${cardId}.mp3`;

	if (manifest.assets.audio.files.includes(wavName)) {
		return `${STORAGE_CONFIG.baseUrl}/audio/${wavName}`;
	}

	if (manifest.assets.audio.files.includes(mp3Name)) {
		return `${STORAGE_CONFIG.baseUrl}/audio/${mp3Name}`;
	}

	return null;
}

/**
 * טוען נכס מראש (Preload) כדי למנוע עיכובים במשחק.
 */
function preloadAsset(url: string, type: 'image' | 'audio') {
	if (!url) return;

	if (type === 'image') {
		const img = new Image();
		img.src = url;
	} else if (type === 'audio') {
		const audio = new Audio();
		audio.src = url;
		audio.load(); // מכריח טעינה גם אם לא מנגנים
	}
}

/**
 * טעינה מוקדמת של רשימת כרטיסים ספציפית (לפי מזהים).
 * שימושי אם רוצים לטעון רק את הנכסים של השלב/הקטגוריה הנוכחית כדי לחסוך בתעבורה.
 */
export function preloadCards(cardIds: string[]) {
	if (typeof window === 'undefined') return;

	console.log(`Starting preload for ${cardIds.length} cards...`);

	cardIds.forEach((id) => {
		// טעינת תמונה
		const imgUrl = getCardImageUrl(id);
		preloadAsset(imgUrl, 'image');

		// טעינת סאונד (אם קיים)
		const audioUrl = getCardAudioUrl(id);
		if (audioUrl) {
			preloadAsset(audioUrl, 'audio');
		}
	});
}

/**
 * מפעיל טעינה מוקדמת של כל הנכסים (תמונות וסאונד) המופיעים במניפסט.
 * פונקציה זו צריכה להיקרא בתחילת ריצת האפליקציה אם רוצים שהכל יהיה זמין מיד.
 */
export function preloadAllAssets() {
	if (typeof window === 'undefined') return; // הרצה רק בצד לקוח

	console.log('Starting background preloading of ALL assets from manifest.');

	// טעינת תמונות
	const cardsPath = manifest.assets.images.path.replace(/^\//, ''); // חיסור סלאש התחלתי אם קיים
	manifest.assets.images.files.forEach((file) => {
		const url = getAssetUrl(`${cardsPath}/${file}`);
		preloadAsset(url, 'image');
	});

	// טעינת אודיו (מילים)
	const audioPath = manifest.assets.audio.path.replace(/^\//, '');
	manifest.assets.audio.files.forEach((file) => {
		const url = getAssetUrl(`${audioPath}/${file}`);
		preloadAsset(url, 'audio');
	});

	// טעינת צלילי מערכת
	const uiPath = manifest.assets.ui_sounds.path.replace(/^\//, '');
	manifest.assets.ui_sounds.files.forEach((file) => {
		const url = getAssetUrl(`${uiPath}/${file}`);
		preloadAsset(url, 'audio');
	});
}

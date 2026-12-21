import type { Collection } from 'platform-client';
import type { SessionCard } from './session-types';

/** הניקוד מוצג עם אות הבסיס. השוואת הקלט נשארת מול טקסט היעד. */
export function lettersForDisplay(word: string, vocalized?: string) {
	const bare = Array.from(word);
	if (!vocalized) return bare;
	const letters: string[] = [];
	for (const char of vocalized) {
		if (/^\p{Mark}$/u.test(char) && letters.length) letters[letters.length - 1] += char;
		else letters.push(char);
	}
	return letters.length === bare.length ? letters : bare;
}

/** כרטיסי המפגש מקבלים עותק קבוע. כל כתובות הקבצים שייכות למפגש בלבד. */
export function assignmentCards(
	collection: Collection,
	url: (blob: Blob) => string
): SessionCard[] {
	const { id, data, assets } = collection;
	return data.items.flatMap((item) => {
		if (item.type !== 'word') return [];
		const asset = (kind: 'image' | 'audio') => {
			const file = assets.find((asset) => asset.itemId === item.id && asset.kind === kind);
			return file && url(file.blob);
		};
		return [
			{
				id: item.id,
				word: item.text,
				contentRevision: JSON.stringify([id, data.revision]),
				media: {
					image: asset('image'),
					audio: asset('audio'),
					vocalizedText: item.vocalizedText,
					spokenText: item.spokenText
				}
			}
		];
	});
}

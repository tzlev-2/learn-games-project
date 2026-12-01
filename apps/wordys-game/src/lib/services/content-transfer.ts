import { type } from 'arktype';
import { err, ok, type Result } from 'learn-booster-kit';

export const SHELVES_KEY = 'wordys_shelves';
export const SELECTION_PREFIX = 'wordys_selection_';

const CardSchema = type({ id: 'string > 0', word: 'string' });
const BoxSchema = type({
	id: 'string > 0',
	name: 'string',
	cards: CardSchema.array(),
	'color?': 'string',
	'coverCardId?': 'string'
});
export const ShelvesSchema = type({
	id: 'string > 0',
	name: 'string',
	boxes: BoxSchema.array(),
	'color?': 'string',
	'coverBoxId?': 'string'
}).array();
const ImageSchema = type({
	id: 'string > 0',
	mimeType: 'string',
	base64: 'string > 0',
	savedAt: 'number >= 0'
});
export const ContentArchiveSchema = type({
	schemaVersion: '1',
	exportedAt: 'string',
	wordys_shelves: ShelvesSchema,
	selections: { '[string]': 'string[]' },
	images: ImageSchema.array()
});

export type ContentArchive = typeof ContentArchiveSchema.infer;
export type ContentImage = typeof ImageSchema.infer;
export type ContentErrorKind =
	| 'validation'
	| 'read'
	| 'download'
	| 'backup'
	| 'write'
	| 'rollback'
	| 'busy'
	| 'cancelled'
	| 'changed';
export interface ContentError {
	kind: ContentErrorKind;
	detail?: string;
}
export interface ContentSummary {
	shelves: number;
	boxes: number;
	words: number;
	images: number;
}

const invalid = (detail: string) => err<never, ContentError>({ kind: 'validation', detail });
const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/** מאמת פורמט ומזהים בלי לנקות הפניות שנשארו אחרי מחיקה בממשק. */
export function validateContentArchive(input: unknown): Result<ContentArchive, ContentError> {
	const archive = ContentArchiveSchema(input);
	if (archive instanceof type.errors) return invalid(archive.summary);
	if (
		!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(archive.exportedAt) ||
		!Number.isFinite(Date.parse(archive.exportedAt)) ||
		new Date(archive.exportedAt).toISOString() !== archive.exportedAt
	)
		return invalid('exportedAt');

	const shelfIds = new Set<string>();
	const cardIds = new Set<string>();
	const selectionKeys = new Set<string>();
	for (const shelf of archive.wordys_shelves) {
		if (shelfIds.has(shelf.id)) return invalid('duplicate shelf');
		shelfIds.add(shelf.id);
		const boxIds = new Set<string>();
		for (const box of shelf.boxes) {
			const key = `${SELECTION_PREFIX}${shelf.id}_${box.id}`;
			if (boxIds.has(box.id) || selectionKeys.has(key))
				return invalid('duplicate box or selection key');
			boxIds.add(box.id);
			selectionKeys.add(key);
			for (const card of box.cards) {
				if (cardIds.has(card.id)) return invalid('duplicate card');
				cardIds.add(card.id);
			}
		}
	}
	// המחיקות הקיימות אינן מסירות בחירות או תמונות כיסוי. שומרים אותן כפי שהן.
	for (const key of Object.keys(archive.selections))
		if (!key.startsWith(SELECTION_PREFIX)) return invalid('selection key');
	const imageIds = new Set<string>();
	for (const image of archive.images) {
		if (imageIds.has(image.id)) return invalid('duplicate image');
		imageIds.add(image.id);
		if (
			!Number.isSafeInteger(image.savedAt) ||
			(image.mimeType !== '' && !/^image\/[a-zA-Z0-9.+-]+$/.test(image.mimeType))
		)
			return invalid('image metadata');
		if (!base64Pattern.test(image.base64)) return invalid('base64');
		// בודקים גם סיביות ריפוד: מחרוזת שניתנת לפענוח אינה בהכרח base64 תקני.
		try {
			if (btoa(atob(image.base64)) !== image.base64) return invalid('base64 padding');
		} catch {
			return invalid('base64');
		}
	}
	return ok(archive);
}

/** מפרסר קובץ חיצוני; כל כשל מוחזר כ־Result. */
export function parseContentArchive(json: string): Result<ContentArchive, ContentError> {
	try {
		return validateContentArchive(JSON.parse(json));
	} catch {
		return invalid('JSON');
	}
}

/** מחזיר סיכום להצגה לפני אישור ההחלפה. */
export function summarizeContent(archive: ContentArchive): ContentSummary {
	return {
		shelves: archive.wordys_shelves.length,
		boxes: archive.wordys_shelves.reduce((n, shelf) => n + shelf.boxes.length, 0),
		words: archive.wordys_shelves.reduce(
			(n, shelf) => n + shelf.boxes.reduce((m, box) => m + box.cards.length, 0),
			0
		),
		images: archive.images.length
	};
}

/** מקודד בתים ללא שינוי התמונה או סוג הקובץ. */
export function bytesToBase64(bytes: Uint8Array): string {
	let binary = '';
	for (let offset = 0; offset < bytes.length; offset += 0x8000)
		binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
	return btoa(binary);
}

/** מפענח תמונה שכבר עברה ולידציה. */
export function imageToBlob(image: ContentImage): Blob {
	return new Blob([Uint8Array.from(atob(image.base64), (char) => char.charCodeAt(0))], {
		type: image.mimeType
	});
}

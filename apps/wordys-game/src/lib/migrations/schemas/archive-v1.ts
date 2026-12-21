import { type } from 'arktype';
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

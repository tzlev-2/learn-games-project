import { type } from 'arktype';

// שדות הרחבה בתוך התוכן נשמרים, כולל imageUrl מכרטיסי המורשת.
export const CardSchema = type({ id: 'string > 0', word: 'string > 0', 'imageUrl?': 'string' });
export const BoxSchema = type({
	id: 'string > 0',
	name: 'string > 0',
	cards: CardSchema.array(),
	'color?': 'string',
	'coverCardId?': 'string'
});
export const ShelfSchema = type({
	id: 'string > 0',
	name: 'string > 0',
	boxes: BoxSchema.array(),
	'color?': 'string',
	'coverBoxId?': 'string'
});
export const ShelvesSchema = ShelfSchema.array();
export const LegacyWords = type({
	id: 'string > 0',
	word: 'string > 0',
	imageUrl: 'string'
}).array();
export const ShelvesV1 = type({ '+': 'reject', schemaVersion: '1', shelves: ShelvesSchema });
export const LegacySelection = type('string[]');
export const SelectionV1 = type({ '+': 'reject', schemaVersion: '1', ids: LegacySelection });

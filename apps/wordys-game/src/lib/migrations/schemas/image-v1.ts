import { type } from 'arktype';

const fields = {
	id: 'string > 0',
	blob: type
		.instanceOf(Blob)
		.narrow((blob) => blob.size > 0 && (!blob.type || /^image\/[a-z0-9.+-]+$/i.test(blob.type))),
	savedAt: type('number >= 0').narrow((value) => Number.isSafeInteger(value))
} as const;
export const LegacyImage = type({ '+': 'reject', ...fields });
export const ImageV1 = type({ '+': 'reject', schemaVersion: '1', ...fields });

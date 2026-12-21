import { readDocument } from './document';
import { LegacyImage, ImageV1 } from './schemas/image-v1';
import {
	LegacySelection,
	SelectionV1,
	ShelvesSchema,
	ShelvesV1,
	LegacyWords
} from './schemas/content-v1';
import { ContentArchiveSchema } from './schemas/archive-v1';
import { LegacyManifest, ManifestV1 } from './schemas/manifest-v1';
import { contentLanguage } from '../services/language';

export const SHELVES_KEY = 'wordys_shelves';
export const WORDS_KEY = 'wordys_words';
export const SELECTION_PREFIX = 'wordys_selection_';

export const readShelves = (raw: unknown) =>
	readDocument(raw, {
		version: 1,
		schema: ShelvesV1,
		legacy: [{ schema: ShelvesSchema, upgrade: (shelves) => ({ schemaVersion: 1, shelves }) }]
	});

// כאן המקור נקבע לפי המפתח, כדי שמערך ריק לא יזוהה כשני פורמטים שונים.
export const readOldWords = (raw: unknown) =>
	readDocument(Array.isArray(raw) ? raw : null, {
		version: 1,
		schema: ShelvesV1,
		legacy: [
			{
				schema: LegacyWords,
				upgrade: (cards) => ({
					schemaVersion: 1,
					shelves: [
						{
							id: 'wordys-legacy-shelf',
							name: contentLanguage.legacyShelf,
							boxes: [{ id: 'wordys-legacy-box', name: contentLanguage.legacyBox, cards }]
						}
					]
				})
			}
		]
	});

export const readSelection = (raw: unknown) =>
	readDocument(raw, {
		version: 1,
		schema: SelectionV1,
		legacy: [{ schema: LegacySelection, upgrade: (ids) => ({ schemaVersion: 1, ids }) }]
	});

export const readImage = (raw: unknown) =>
	readDocument(raw, {
		version: 1,
		schema: ImageV1,
		legacy: [
			{
				schema: LegacyImage,
				upgrade: (image) => (LegacyImage.allows(image) ? { ...image, schemaVersion: 1 } : null)
			}
		]
	});

export const readArchive = (raw: unknown) =>
	readDocument(raw, { version: 1, schema: ContentArchiveSchema });

export const readManifest = (raw: unknown) =>
	readDocument(raw, {
		version: 1,
		schema: ManifestV1,
		legacy: [
			{
				schema: LegacyManifest,
				upgrade: (manifest) =>
					LegacyManifest.allows(manifest) ? { ...manifest, schemaVersion: 1 } : null
			}
		]
	});

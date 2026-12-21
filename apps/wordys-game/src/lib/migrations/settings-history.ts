import { readDocument } from './document';
import { DEFAULT_SETTINGS, SettingsRecordSchema } from './schemas/settings-v5';
import { LegacySettings, V1, V2, V3, V4, V5 } from './schemas/settings-legacy';

function toVersion(value: unknown, schemaVersion: number) {
	if (!SettingsRecordSchema.allows(value)) return null;
	const mode =
		value.wordDisplayMode === undefined && typeof value.showWord === 'boolean'
			? { wordDisplayMode: value.showWord ? 'letters' : 'hidden' }
			: {};
	return { ...value, ...mode, schemaVersion };
}

export const settingsHistory = {
	version: 5,
	schema: V5,
	previous: { 1: V1, 2: V2, 3: V3, 4: V4 },
	steps: {
		1: (input: unknown) => toVersion(input, 2),
		2: (input: unknown) => toVersion(input, 3),
		3: (input: unknown) => toVersion(input, 4),
		4: (input: unknown) => ({ ...DEFAULT_SETTINGS, ...toVersion(input, 5) })
	},
	legacy: [{ schema: LegacySettings, upgrade: (input: unknown) => toVersion(input, 1) }]
} as const;

/** הגרסה 0 סומנה בעבר גם במפורש. שדה version הוא הכינוי המקורי לגרסה 1. */
export function readSettings(input: unknown) {
	let value = input;
	if (SettingsRecordSchema.allows(input) && input.schemaVersion === 0) {
		const copy = { ...input };
		delete copy.schemaVersion;
		value = copy;
	}
	return readDocument(value, settingsHistory);
}

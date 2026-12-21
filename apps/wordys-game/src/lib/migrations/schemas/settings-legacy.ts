import { type } from 'arktype';
import { SettingsRecordSchema, WordysSettingsSchemaV5, settingsFields } from './settings-v5';

// אלה פורמטים של הגדרות חלקיות. בדיקת ערך קיים אינה משלימה ערך לא תקין.
const LegacyFields = type(settingsFields).partial().merge({
	'showWord?': 'boolean',
	'version?': '1',
	'wordsPerBooster?': 'unknown'
});
export function validSettingsFields(input: unknown) {
	return SettingsRecordSchema.allows(input) && LegacyFields.allows(input);
}
const knownSettings = (value: Record<string, unknown>) =>
	validSettingsFields(value) &&
	Object.keys(value).some((key) => Object.hasOwn(settingsFields, key) || key === 'showWord');

export const LegacySettings = SettingsRecordSchema.narrow(knownSettings);
export const V1 = type({ schemaVersion: '1' }).narrow(knownSettings);
export const V2 = type({ schemaVersion: '2' }).narrow(knownSettings);
export const V3 = type({ schemaVersion: '3' }).narrow(knownSettings);
export const V4 = type({ schemaVersion: '4' }).narrow(knownSettings);
export const V5 = WordysSettingsSchemaV5.narrow(validSettingsFields);

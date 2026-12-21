import { type } from 'arktype';
export const SETTINGS_VERSION = 5;
export const SettingsRecordSchema = type({ '[string]': 'unknown' }).narrow(
	(value) => !Array.isArray(value)
);
const safeInteger = type('number').narrow((value) => Number.isSafeInteger(value));
const nonnegativeInteger = safeInteger.narrow((value) => value >= 0);
export const settingsFields = {
	wordDisplayMode: type("'hidden' | 'letters' | 'word'"),
	errorFeedback: type('boolean'),
	highlightCurrentChar: type('boolean'),
	cardRepetitions: type('0 | 1 | 2 | 3 | 5 | 10'),
	virtualKeyboardMode: type("'none' | 'full' | 'focused'"),
	boosterEnabled: type('boolean'),
	autoBoosterLoop: type('boolean'),
	hintEnabled: type('boolean'),
	hintDuration: safeInteger.narrow((value) => value >= 500),
	hintCooldown: nonnegativeInteger,
	beginnerMode: type('boolean'),
	speakLetters: type('boolean')
};
export const WordysSettingsSchemaV5 = type({
	schemaVersion: '5',
	...settingsFields,
	// שדה מורשת נשמר כמות שהוא ל-round-trip ואינו מקור לסף המשחק.
	'wordsPerBooster?': 'unknown'
});
export type Settings = typeof WordysSettingsSchemaV5.infer;
export type SettingsKey = keyof typeof settingsFields;
export const DEFAULT_SETTINGS: Settings = {
	schemaVersion: 5,
	wordDisplayMode: 'letters',
	errorFeedback: true,
	highlightCurrentChar: true,
	cardRepetitions: 2,
	virtualKeyboardMode: 'full',
	boosterEnabled: true,
	autoBoosterLoop: false,
	hintEnabled: true,
	hintDuration: 1500,
	hintCooldown: 0,
	beginnerMode: false,
	speakLetters: false
};

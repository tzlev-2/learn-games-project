import { type } from 'arktype';
import { err, ok, type Result } from 'learn-booster-kit';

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
export interface SettingsWarning {
	field: string;
	reason: 'missing' | 'invalid';
}
export interface SettingsFailure {
	kind: 'validation' | 'unsupported-version';
	summary: string;
}
export interface DecodedSettings {
	value: Settings;
	warnings: SettingsWarning[];
	migrated: boolean;
}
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

/** פענוח גרסת המקור בלבד, לפני הפעלת מנוע הקיט במעטפת. */
export function parseSettingsEnvelope(
	input: unknown
): Result<{ schemaVersion: number; data: Record<string, unknown> }, SettingsFailure> {
	const record = SettingsRecordSchema(input);
	if (record instanceof type.errors) return err({ kind: 'validation', summary: record.summary });
	const version = record.schemaVersion === undefined ? 0 : record.schemaVersion;
	if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 0)
		return err({ kind: 'validation', summary: 'invalid-version' });
	if (version > SETTINGS_VERSION)
		return err({ kind: 'unsupported-version', summary: 'future-version' });
	return ok({
		schemaVersion: Math.max(1, version),
		data: {
			...record,
			...(record.wordDisplayMode === undefined && typeof record.showWord === 'boolean'
				? { wordDisplayMode: record.showWord ? 'letters' : 'hidden' }
				: {})
		}
	});
}

export function migrateLegacySettings(data: Record<string, unknown>): Record<string, unknown> {
	return {
		...data,
		...(data.wordDisplayMode === undefined && typeof data.showWord === 'boolean'
			? { wordDisplayMode: data.showWord ? 'letters' : 'hidden' }
			: {}),
		schemaVersion: 1
	};
}

/** צעדים טהורים; הרישום והלולאה שייכים למנוע הקיט. */
export function migrateWordysSettingsStep(input: unknown, oldVersion: number): unknown {
	const record = SettingsRecordSchema(input);
	if (record instanceof type.errors) return input;
	return { ...record, schemaVersion: oldVersion + 1 };
}

/** תיקון שדה פגום בלבד, ושימור שדות שאינם בשליטת מסך ההגדרות. */
export function decodeWordysSettings(input: unknown): Result<DecodedSettings, SettingsFailure> {
	const envelope = parseSettingsEnvelope(input);
	if (envelope.isErr()) return err(envelope.error);
	const source = envelope.value.data;
	const candidate: Record<string, unknown> = { ...source, schemaVersion: SETTINGS_VERSION };
	const warnings: SettingsWarning[] = [];
	for (const [key, schema] of Object.entries(settingsFields)) {
		const checked = schema(source[key]);
		if (checked instanceof type.errors) {
			candidate[key] = DEFAULT_SETTINGS[key as SettingsKey];
			warnings.push({ field: key, reason: source[key] === undefined ? 'missing' : 'invalid' });
		} else candidate[key] = checked;
	}
	const validated = WordysSettingsSchemaV5(candidate);
	if (validated instanceof type.errors)
		return err({ kind: 'validation', summary: validated.summary });
	return ok({
		value: validated,
		warnings,
		migrated: source.schemaVersion !== SETTINGS_VERSION || warnings.length > 0
	});
}

/** שמירה מפורשת דוחה קלט פגום ואינה מפעילה repair כמו מסלול טעינה. */
export function parseSettingsPatch(
	current: Settings,
	patch: unknown
): Result<Settings, SettingsFailure> {
	const record = SettingsRecordSchema(patch);
	if (record instanceof type.errors) return err({ kind: 'validation', summary: record.summary });
	if (Object.keys(record).some((key) => !(key in settingsFields)))
		return err({ kind: 'validation', summary: 'unknown-setting' });
	const validated = WordysSettingsSchemaV5({
		...current,
		...record,
		schemaVersion: SETTINGS_VERSION
	});
	return validated instanceof type.errors
		? err({ kind: 'validation', summary: validated.summary })
		: ok(validated);
}

export type NumericSetting =
	| 'hintDuration'
	| 'hintCooldown'
	| 'turnsPerReward'
	| 'rewardDisplayDurationMs';
/** פענוח מלא של draft; משכי התצוגה בשניות, והאחסון במילישניות. */
export function parseNumericDraft(
	field: NumericSetting,
	raw: string
): Result<number, SettingsFailure> {
	if (!/^(?:\d+)(?:\.\d+)?$/.test(raw.trim()))
		return err({ kind: 'validation', summary: 'invalid-number' });
	const value = Number(raw);
	const converted =
		field === 'hintDuration' || field === 'rewardDisplayDurationMs'
			? Math.round(value * 1000)
			: value;
	const minimum =
		field === 'hintDuration'
			? 500
			: field === 'rewardDisplayDurationMs'
				? 1000
				: field === 'turnsPerReward'
					? 1
					: 0;
	const precise =
		field === 'hintDuration' || field === 'rewardDisplayDurationMs'
			? Math.abs(value * 1000 - converted) < 0.000001
			: true;
	if (!Number.isSafeInteger(converted) || !precise || converted < minimum)
		return err({ kind: 'validation', summary: 'invalid-number' });
	return ok(converted);
}

// החזית נשארת על פרופילים v3 של dev; סכמה ומיגרציה בלבד הועברו מהתיקון.
import type { GameSettingsDefinition } from 'learn-booster-kit';
export const CURRENT_VERSION = SETTINGS_VERSION;
export const WordysSettingsSchema = WordysSettingsSchemaV5;
export function migrateSettings(raw: unknown, _oldVersion: number): unknown {
	const result = decodeWordysSettings(raw);
	return result.isOk() ? result.value.value : raw;
}
export const settingsDefinition = {
	gameId: 'wordys-game',
	defaults: DEFAULT_SETTINGS,
	schema: WordysSettingsSchemaV5,
	currentVersion: SETTINGS_VERSION,
	migrate: migrateSettings,
	legacyStorageKey: 'wordys-settings',
	migrateLegacy: (raw: unknown) => migrateSettings(raw, 0)
} satisfies GameSettingsDefinition<Settings>;

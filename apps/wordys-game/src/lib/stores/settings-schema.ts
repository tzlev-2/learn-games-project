import { type } from 'arktype';
import { err, ok, type Result, type GameSettingsDefinition } from 'learn-booster-kit';

import {
	SETTINGS_VERSION,
	SettingsRecordSchema,
	WordysSettingsSchemaV5,
	settingsFields,
	DEFAULT_SETTINGS,
	type Settings
} from '../migrations/schemas/settings-v5';
export * from '../migrations/schemas/settings-v5';
import { readSettings, settingsHistory } from '../migrations/settings-history';
export interface SettingsFailure {
	kind: 'validation' | 'unsupported-version';
	summary: string;
}
export interface DecodedSettings {
	value: Settings;
	migrated: boolean;
}

/** פענוח כל הנתונים לפני העברה למעטפת הקיט. */
export function decodeWordysSettings(input: unknown): Result<DecodedSettings, SettingsFailure> {
	const decoded = readSettings(input);
	if (!decoded.ok)
		return err({
			kind: decoded.reason === 'future' ? 'unsupported-version' : 'validation',
			summary: decoded.reason
		});
	return ok({ value: decoded.value, migrated: decoded.from !== SETTINGS_VERSION });
}

/** כל קריאה מהקיט מקדמת צעד יחיד. המעטפת מאמתת את המקור לפני אתחול הקיט. */
export function migrateWordysSettingsStep(input: unknown, oldVersion: number): unknown {
	if (!SettingsRecordSchema.allows(input) || !Object.hasOwn(settingsHistory.steps, oldVersion))
		return input;
	const version = oldVersion as keyof typeof settingsHistory.steps;
	const source = { ...input, schemaVersion: version };
	if (!settingsHistory.previous[version].allows(source)) return input;
	const next = settingsHistory.steps[version](source);
	const target =
		version === 4
			? settingsHistory.schema
			: settingsHistory.previous[(version + 1) as keyof typeof settingsHistory.previous];
	return target.allows(next) ? next : input;
}

/** בשמירה מפורשת מותרים רק השדות שהמשחק מנהל. */
export function parseSettingsPatch(
	current: Settings,
	patch: unknown
): Result<Settings, SettingsFailure> {
	const record = SettingsRecordSchema(patch);
	if (record instanceof type.errors) return err({ kind: 'validation', summary: record.summary });
	if (Object.keys(record).some((key) => !Object.hasOwn(settingsFields, key)))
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

export const CURRENT_VERSION = SETTINGS_VERSION;
export const WordysSettingsSchema = WordysSettingsSchemaV5;
export function migrateSettings(raw: unknown): unknown {
	const result = decodeWordysSettings(raw);
	return result.isOk() ? result.value.value : raw;
}
export const settingsDefinition = {
	gameId: 'wordys-game',
	defaults: DEFAULT_SETTINGS,
	schema: WordysSettingsSchemaV5,
	currentVersion: SETTINGS_VERSION,
	migrate: migrateWordysSettingsStep,
	legacyStorageKey: 'wordys-settings',
	migrateLegacy: migrateSettings
} satisfies GameSettingsDefinition<Settings>;

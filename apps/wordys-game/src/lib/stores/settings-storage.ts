import { type } from 'arktype';
import {
	defineGameSettings,
	err,
	ok,
	type GameSettingsHandle,
	type Result,
	type ValidationError
} from 'learn-booster-kit';
import { DEFAULT_SETTINGS, settingsDefinition, type Settings } from './settings-schema';
import { readSettings } from '../migrations/settings-history';
import { validSettingsFields } from '../migrations/schemas/settings-legacy';

const settingsMap = type({ '[string]': 'unknown' }).narrow((value) => !Array.isArray(value));
const entrySchema = type({ schemaVersion: '1 | 2 | 3 | 4 | 5', data: settingsMap });
const profile = type({
	'gameSettings?': settingsMap,
	'config?': { 'gameSettings?': settingsMap }
});
const profiles = type({
	'schemaVersion?': '1 | 2 | 3',
	profiles: type({ '[string]': profile }).narrow((value) => !Array.isArray(value)),
	'generalGameSettings?': settingsMap
});
const gameId = settingsDefinition.gameId;

function validEntry(value: unknown, override: boolean) {
	if (value === undefined) return true;
	if (!entrySchema.allows(value)) return false;
	const { data, schemaVersion } = value;
	if ('schemaVersion' in data && data.schemaVersion !== schemaVersion) return false;
	if (override) return validSettingsFields(data);
	return readSettings({ ...data, schemaVersion }).ok;
}

/** הקיט ממזג את הדריסות ומבצע שמירה כבר באתחול. לכן בודקים כל מקור לפני הרישום. */
export function validWordysProfiles(input: unknown) {
	if (!profiles.allows(input)) return false;
	if (!validEntry(input.generalGameSettings?.[gameId], false)) return false;
	for (const item of Object.values(input.profiles)) {
		const legacy = item.config?.gameSettings?.[gameId];
		if (legacy !== undefined && !readSettings(legacy).ok) return false;
		if (!validEntry(item.gameSettings?.[gameId], input.schemaVersion === 3)) return false;
	}
	return true;
}

export function inspectSettingsStorage(): Result<void, ValidationError> {
	if (typeof window === 'undefined') return ok(undefined);
	try {
		const raw = localStorage.getItem(settingsDefinition.legacyStorageKey);
		if (raw !== null) {
			const parsed = readSettings(JSON.parse(raw));
			if (!parsed.ok) return err({ kind: 'validation', summary: parsed.reason });
		}
		for (const key of ['learn-booster-profiles:v1', 'gingim-booster-profiles:v1']) {
			const stored = localStorage.getItem(key);
			if (stored !== null && !validWordysProfiles(JSON.parse(stored)))
				return err({ kind: 'validation', summary: 'invalid-profiles' });
		}
		return ok(undefined);
	} catch {
		return err({ kind: 'validation', summary: 'settings-read' });
	}
}

/** בנתונים חסומים אין ליצור מנהל פרופילים כותב. הממשק מציג את כשל האתחול הקיים. */
export function createWordysSettings(): GameSettingsHandle<Settings> & {
	failure?: ValidationError;
} {
	const check = inspectSettingsStorage();
	if (check.isOk()) return defineGameSettings(settingsDefinition);
	const get = () => ({ ...DEFAULT_SETTINGS });
	return {
		failure: check.error,
		get,
		getGeneral: get,
		getOverride: () => ({}),
		overriddenKeys: () => [],
		set: () => err(check.error),
		clearOverride: () => err(check.error),
		subscribe(cb) {
			cb(get());
			return () => {};
		}
	};
}

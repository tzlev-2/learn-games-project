import {
	registerGameSchema,
	runGameSettingsMigrations,
	err,
	ok,
	type Result
} from 'learn-booster-kit';
import {
	DEFAULT_SETTINGS,
	SETTINGS_VERSION,
	decodeWordysSettings,
	parseSettingsEnvelope,
	migrateWordysSettingsStep,
	parseSettingsPatch,
	type Settings,
	type SettingsFailure,
	type SettingsKey,
	type SettingsWarning
} from './settings-schema';
export type { Settings } from './settings-schema';

export const SETTINGS_STORAGE_KEY = 'wordys-settings';
export const SETTINGS_BACKUP_KEY = 'wordys-settings:backup:v5';
export const WORDYS_GAME_ID = 'wordys-game';
export interface SettingsStorage {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}
export type SettingsStoreError =
	| SettingsFailure
	| { kind: 'storage' | 'backup' | 'recovery' | 'conflict'; cause?: unknown };

/** מתאם אחסון מפורש: אין autosave של ערכים לא מאומתים. */
export function createSettingsStore() {
	let value = $state<Settings>({ ...DEFAULT_SETTINGS });
	let error = $state<SettingsStoreError | null>(null);
	let warnings = $state<SettingsWarning[]>([]);
	let readOnly = $state(false);
	let loaded = false;
	let storage: SettingsStorage | null = null;
	let lastRaw: string | null = null;
	let extras: Record<string, unknown> = {};

	function load(source?: SettingsStorage): Result<Settings, SettingsStoreError> {
		if (loaded) return error ? err(error) : ok(value);
		loaded = true;
		registerGameSchema(WORDYS_GAME_ID, {
			currentVersion: SETTINGS_VERSION,
			migrate: migrateWordysSettingsStep
		});
		try {
			storage = source ?? globalThis.localStorage;
			lastRaw = storage.getItem(SETTINGS_STORAGE_KEY);
			if (lastRaw === null) return ok(value);
			let parsed: unknown;
			try {
				parsed = JSON.parse(lastRaw);
			} catch (cause) {
				error = { kind: 'validation', summary: 'invalid-json' };
				readOnly = true;
				return err(error);
			}
			const envelope = parseSettingsEnvelope(parsed);
			if (envelope.isErr()) {
				error = envelope.error;
				readOnly = true;
				return err(error);
			}
			extras = { ...envelope.value.data };
			const migrated = runGameSettingsMigrations(WORDYS_GAME_ID, envelope.value);
			const decoded = decodeWordysSettings(migrated.data);
			if (decoded.isErr()) {
				error = decoded.error;
				readOnly = true;
				return err(error);
			}
			warnings = decoded.value.warnings;
			value = decoded.value.value;
			const needsWrite = envelope.value.schemaVersion < SETTINGS_VERSION || decoded.value.migrated;
			if (needsWrite) {
				try {
					storage.setItem(SETTINGS_BACKUP_KEY, lastRaw);
				} catch (cause) {
					error = { kind: 'backup', cause };
					readOnly = true;
					return err(error);
				}
				try {
					const candidate = JSON.stringify({ ...extras, ...value });
					storage.setItem(SETTINGS_STORAGE_KEY, candidate);
					lastRaw = candidate;
				} catch (cause) {
					error = { kind: 'storage', cause };
					return err(error);
				}
			}
			return ok(value);
		} catch (cause) {
			error = { kind: 'storage', cause };
			readOnly = true;
			return err(error);
		}
	}

	function patch(input: unknown): Result<Settings, SettingsStoreError> {
		if (readOnly || !storage) {
			error = { kind: 'recovery' };
			return err(error);
		}
		const parsed = parseSettingsPatch(value, input);
		if (parsed.isErr()) {
			error = parsed.error;
			return err(error);
		}
		try {
			if (storage.getItem(SETTINGS_STORAGE_KEY) !== lastRaw) {
				error = { kind: 'conflict' };
				return err(error);
			}
			const candidate = JSON.stringify({ ...extras, ...parsed.value });
			storage.setItem(SETTINGS_STORAGE_KEY, candidate);
			lastRaw = candidate;
			value = parsed.value;
			error = null;
			return ok(value);
		} catch (cause) {
			error = { kind: 'storage', cause };
			return err(error);
		}
	}

	return {
		load,
		patch,
		set(key: SettingsKey, input: unknown) {
			return patch({ [key]: input });
		},
		toJSON: () => ({ ...extras, ...value }),
		get snapshot() {
			return value;
		},
		get error() {
			return error;
		},
		get warnings() {
			return warnings;
		},
		get readOnly() {
			return readOnly;
		},
		get wordDisplayMode() {
			return value.wordDisplayMode;
		},
		get errorFeedback() {
			return value.errorFeedback;
		},
		get highlightCurrentChar() {
			return value.highlightCurrentChar;
		},
		get cardRepetitions() {
			return value.cardRepetitions;
		},
		get virtualKeyboardMode() {
			return value.virtualKeyboardMode;
		},
		get boosterEnabled() {
			return value.boosterEnabled;
		},
		get autoBoosterLoop() {
			return value.autoBoosterLoop;
		},
		get hintEnabled() {
			return value.hintEnabled;
		},
		get hintDuration() {
			return value.hintDuration;
		},
		get hintCooldown() {
			return value.hintCooldown;
		},
		get beginnerMode() {
			return value.beginnerMode;
		},
		get speakLetters() {
			return value.speakLetters;
		}
	};
}
export const settings = createSettingsStore();

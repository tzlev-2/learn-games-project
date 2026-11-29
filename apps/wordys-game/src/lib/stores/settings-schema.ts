import { type } from 'arktype';
import type { GameSettingsDefinition } from 'learn-booster-kit';

export const CURRENT_VERSION = 4;
const nonnegativeFiniteNumber = type('number >= 0').narrow(Number.isFinite);

export const WordysSettingsSchema = type({
	wordDisplayMode: "'hidden' | 'letters' | 'word'",
	errorFeedback: 'boolean',
	highlightCurrentChar: 'boolean',
	cardRepetitions: nonnegativeFiniteNumber,
	virtualKeyboardMode: "'none' | 'full' | 'focused'",
	boosterEnabled: 'boolean',
	wordsPerBooster: nonnegativeFiniteNumber,
	autoBoosterLoop: 'boolean',
	hintEnabled: 'boolean',
	hintDuration: nonnegativeFiniteNumber,
	hintCooldown: nonnegativeFiniteNumber,
	beginnerMode: 'boolean',
	speakLetters: 'boolean'
});
export type Settings = typeof WordysSettingsSchema.infer;

export const DEFAULT_SETTINGS: Settings = {
	wordDisplayMode: 'letters',
	errorFeedback: true,
	highlightCurrentChar: true,
	cardRepetitions: 2,
	virtualKeyboardMode: 'full',
	boosterEnabled: true,
	wordsPerBooster: 3,
	autoBoosterLoop: false,
	hintEnabled: true,
	hintDuration: 1500,
	hintCooldown: 0,
	beginnerMode: false,
	speakLetters: false
};

/** ממפה את המסמך הישן כמו החזית המקורית, תוך שימור false ואפס. */
export function migrateLegacySettings(raw: unknown): unknown {
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return raw;
	const fields = raw as Record<string, unknown>;
	const wordDisplayMode =
		!fields.wordDisplayMode && fields.showWord !== undefined
			? fields.showWord
				? 'letters'
				: 'hidden'
			: (fields.wordDisplayMode ?? DEFAULT_SETTINGS.wordDisplayMode);
	return Object.fromEntries(
		Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [
			key,
			key === 'wordDisplayMode' ? wordDisplayMode : (fields[key] ?? fallback)
		])
	);
}

/** כל גרסה קודמת משתמשת באותו מיפוי השדות שהיה במשחק. */
export function migrateSettings(raw: unknown, _oldVersion: number): unknown {
	return migrateLegacySettings(raw);
}

export const settingsDefinition = {
	gameId: 'wordys-game',
	defaults: DEFAULT_SETTINGS,
	schema: WordysSettingsSchema,
	currentVersion: CURRENT_VERSION,
	migrate: migrateSettings,
	legacyStorageKey: 'wordys-settings',
	migrateLegacy: migrateLegacySettings
} satisfies GameSettingsDefinition<Settings>;

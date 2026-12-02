import {
	defineGameSettings,
	type GameSettingsHandle,
	type GameSettingsScope
} from 'learn-booster-kit';
import {
	CURRENT_VERSION,
	DEFAULT_SETTINGS,
	settingsDefinition,
	type Settings
} from './settings-schema';
export type { Settings } from './settings-schema';

export const settingsHandle = defineGameSettings(settingsDefinition);

/** חזית הקריאה של המשחק; הידית היא הכותב היחיד של הגדרות. */
export class SettingsStore {
	private value = $state<Settings>({ ...DEFAULT_SETTINGS });
	private unsubscribe: () => void;

	constructor(private handle: GameSettingsHandle<Settings> = settingsHandle) {
		// מינוי סינכרוני לפני init; עדכון כל שדה בנפרד שומר את תלות האפקטים המקורית.
		this.unsubscribe = handle.subscribe((next) => {
			Object.assign(this.value, next);
		});
	}

	/** תמונת מצב תגובתית לרצף המשחק, ללא כותב או אחסון מקבילים. */
	get snapshot(): Settings {
		return { ...this.value };
	}
	get wordDisplayMode() {
		return this.value.wordDisplayMode;
	}
	get errorFeedback() {
		return this.value.errorFeedback;
	}
	get highlightCurrentChar() {
		return this.value.highlightCurrentChar;
	}
	get cardRepetitions() {
		return this.value.cardRepetitions;
	}
	get virtualKeyboardMode() {
		return this.value.virtualKeyboardMode;
	}
	get boosterEnabled() {
		return this.value.boosterEnabled;
	}
	get wordsPerBooster() {
		return this.value.wordsPerBooster;
	}
	get autoBoosterLoop() {
		return this.value.autoBoosterLoop;
	}
	get hintEnabled() {
		return this.value.hintEnabled;
	}
	get hintDuration() {
		return this.value.hintDuration;
	}
	get hintCooldown() {
		return this.value.hintCooldown;
	}
	get beginnerMode() {
		return this.value.beginnerMode;
	}
	get speakLetters() {
		return this.value.speakLetters;
	}

	set(patch: Partial<Settings>, scope: GameSettingsScope) {
		return this.handle.set(patch, scope);
	}
	reset(scope: GameSettingsScope) {
		return this.handle.set(DEFAULT_SETTINGS, scope);
	}
	toJSON(): Settings & { schemaVersion: number } {
		return this.handle.get();
	}
	destroy() {
		this.unsubscribe();
	}
}

export const settings = new SettingsStore();

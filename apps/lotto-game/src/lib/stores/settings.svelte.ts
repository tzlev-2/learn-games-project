import {
	defineGameSettings,
	type GameSettingsHandle,
	type GameSettingsScope,
	type ProviderSelection
} from 'learn-booster-kit';
import { lottoContent } from '$lib/content';
import { DEFAULT_SETTINGS, settingsDefinition, type LottoSettingsData } from './settings-schema';

export { DEFAULT_SETTINGS };
export type LottoSettings = LottoSettingsData;
export const settingsHandle = defineGameSettings(settingsDefinition);

/** מתאם ריאקטיבי לקריאת המשחק; המינוי אינו כותב לאחסון. */
export class SettingsStore {
	private value = $state.raw<LottoSettingsData>(structuredClone(DEFAULT_SETTINGS));
	private readonly handle: GameSettingsHandle<LottoSettingsData>;
	private readonly unsubscribe: () => void;

	constructor(handle: GameSettingsHandle<LottoSettingsData> = settingsHandle) {
		this.handle = handle;
		this.unsubscribe = handle.subscribe((value) => { this.value = value; });
	}

	get gameMode() { return this.value.gameMode; }
	set gameMode(value: LottoSettingsData['gameMode']) { this.set({ gameMode: value }, 'general'); }
	get pairCount() { return this.value.pairCount; }
	set pairCount(value: LottoSettingsData['pairCount']) { this.set({ pairCount: value }, 'general'); }
	get contentProviderId() { return this.value.contentProviderId; }
	set contentProviderId(value: LottoSettingsData['contentProviderId']) { this.set({ contentProviderId: value }, 'general'); }
	get contentSelections() { return this.value.contentSelections; }
	set contentSelections(value: LottoSettingsData['contentSelections']) { this.set({ contentSelections: value }, 'general'); }
	get contentSettings() { return this.value.contentSettings; }
	set contentSettings(value: LottoSettingsData['contentSettings']) { this.set({ contentSettings: value }, 'general'); }
	get loopMode() { return this.value.loopMode; }
	set loopMode(value: LottoSettingsData['loopMode']) { this.set({ loopMode: value }, 'general'); }
	get totalRounds() { return this.value.totalRounds; }
	set totalRounds(value: LottoSettingsData['totalRounds']) { this.set({ totalRounds: value }, 'general'); }
	get boosterEnabled() { return this.value.boosterEnabled; }
	set boosterEnabled(value: LottoSettingsData['boosterEnabled']) { this.set({ boosterEnabled: value }, 'general'); }
	get autoBooster() { return this.value.autoBooster; }
	set autoBooster(value: LottoSettingsData['autoBooster']) { this.set({ autoBooster: value }, 'general'); }
	get enableDeselect() { return this.value.enableDeselect; }
	set enableDeselect(value: LottoSettingsData['enableDeselect']) { this.set({ enableDeselect: value }, 'general'); }
	get hideMatchedCards() { return this.value.hideMatchedCards; }
	set hideMatchedCards(value: LottoSettingsData['hideMatchedCards']) { this.set({ hideMatchedCards: value }, 'general'); }
	get feedbackDurationSec() { return this.value.feedbackDurationSec; }
	set feedbackDurationSec(value: LottoSettingsData['feedbackDurationSec']) { this.set({ feedbackDurationSec: value }, 'general'); }
	get autoNextRound() { return this.value.autoNextRound; }
	set autoNextRound(value: LottoSettingsData['autoNextRound']) { this.set({ autoNextRound: value }, 'general'); }

	/** כתיבה מפורשת של שדות בלבד, בתחום המבוקש. */
	set(patch: Partial<LottoSettingsData>, scope: GameSettingsScope) {
		return this.handle.set(patch, scope);
	}

	get currentProvider() { return lottoContent.getProvider(this.contentProviderId); }

	getCurrentProviderSettings<T = unknown>(): T {
		const provider = this.currentProvider;
		return { ...provider.getDefaultSettings?.(), ...this.contentSettings[provider.id] } as T;
	}

	getCurrentSelection(): ProviderSelection {
		return structuredClone(this.contentSelections[this.currentProvider.id] ?? this.currentProvider.getDefaultSelection());
	}

	/** מתודות התאימות שומרות שדה עליון שלם, בלי להעתיק שדות אחרים. */
	updateProviderSettings(partial: Record<string, unknown>, scope: GameSettingsScope = 'general') {
		const values = scope === 'general' ? this.handle.getGeneral() : this.handle.get();
		const id = lottoContent.getProvider(values.contentProviderId).id;
		return this.set({ contentSettings: {
			...values.contentSettings,
			[id]: { ...values.contentSettings[id], ...partial }
		} }, scope);
	}

	updateSelection(selection: ProviderSelection, scope: GameSettingsScope = 'general') {
		const values = scope === 'general' ? this.handle.getGeneral() : this.handle.get();
		const id = lottoContent.getProvider(values.contentProviderId).id;
		return this.set({ contentSelections: { ...values.contentSelections, [id]: selection } }, scope);
	}

	setProvider(providerId: string, scope: GameSettingsScope = 'general') {
		return this.set({ contentProviderId: lottoContent.resolveProviderId(providerId) }, scope);
	}

	/** צילום נתונים נקי ממתודות ומפרוקסי, מתאים לשכפול ולאחסון. */
	toJSON(): LottoSettingsData { return structuredClone(this.value); }

	reset(scope: GameSettingsScope = 'general') {
		const values = scope === 'general' ? this.handle.getGeneral() : this.handle.get();
		return this.set({ ...DEFAULT_SETTINGS, contentProviderId: values.contentProviderId }, scope);
	}

	destroy() { this.unsubscribe(); }
}

export const settings = new SettingsStore();

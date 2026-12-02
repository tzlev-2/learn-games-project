import { describe, it, expect } from 'vitest';
import {
	DEFAULT_SETTINGS,
	decodeWordysSettings,
	parseSettingsEnvelope,
	migrateWordysSettingsStep,
	parseSettingsPatch,
	parseNumericDraft
} from './settings-schema';
import { registerGameSchema, runGameSettingsMigrations } from 'learn-booster-kit';
describe('settings boundaries A01/A05', () => {
	it.each([0, 1, 2, 3, 4, 5])(
		'migrates v%i through the kit registry without mutating valid fields',
		(version) => {
			const source = Object.freeze({
				...DEFAULT_SETTINGS,
				schemaVersion: version,
				hintDuration: 2200,
				custom: 'preserved',
				wordsPerBooster: 99
			});
			const envelope = parseSettingsEnvelope(source);
			expect(envelope.isOk()).toBe(true);
			if (envelope.isErr()) return;
			registerGameSchema('wordys-schema-spec', {
				currentVersion: 5,
				migrate: migrateWordysSettingsStep
			});
			const migrated = runGameSettingsMigrations('wordys-schema-spec', envelope.value);
			const decoded = decodeWordysSettings(migrated.data);
			expect(decoded.isOk()).toBe(true);
			if (decoded.isErr()) return;
			expect(decoded.value.value.hintDuration).toBe(2200);
			expect(decoded.value.value.wordsPerBooster).toBe(99);
			expect(decoded.value.value).toMatchObject({ custom: 'preserved' });
			expect(decodeWordysSettings(decoded.value.value)).toEqual(decoded);
			expect(source.schemaVersion).toBe(version);
		}
	);
	it('supports legacy showWord without overriding a present display preference', () => {
		const hidden = parseSettingsEnvelope({ showWord: false });
		expect(hidden.isOk() && hidden.value.data.wordDisplayMode).toBe('hidden');
		const explicit = parseSettingsEnvelope({ showWord: false, wordDisplayMode: 'word' });
		expect(explicit.isOk() && explicit.value.data.wordDisplayMode).toBe('word');
	});
	it('repairs individual corrupt values while preserving valid settings and legacy data', () => {
		const source = Object.freeze({
			...DEFAULT_SETTINGS,
			hintDuration: null,
			hintCooldown: -1,
			speakLetters: 'false',
			beginnerMode: true,
			wordsPerBooster: { old: 'raw' }
		});
		const decoded = decodeWordysSettings(source);
		expect(decoded.isOk()).toBe(true);
		if (decoded.isErr()) return;
		expect(decoded.value.value).toMatchObject({
			hintDuration: 1500,
			hintCooldown: 0,
			speakLetters: false,
			beginnerMode: true,
			wordsPerBooster: { old: 'raw' }
		});
		expect(decoded.value.warnings.map((warning) => warning.field)).toEqual([
			'hintDuration',
			'hintCooldown',
			'speakLetters'
		]);
	});
	it.each([null, [], 9, 'settings', { schemaVersion: 6 }, { schemaVersion: -1 }])(
		'rejects invalid containers or future versions',
		(input) => {
			expect(parseSettingsEnvelope(input).isErr()).toBe(true);
		}
	);
	it('does not repair invalid explicit writes', () => {
		for (const patch of [
			{ hintDuration: NaN },
			{ hintCooldown: Infinity },
			{ hintCooldown: 1.5 },
			{ cardRepetitions: 4 },
			{ wordDisplayMode: 'bad' },
			{ beginnerMode: 'false' }
		])
			expect(parseSettingsPatch(DEFAULT_SETTINGS, patch).isErr()).toBe(true);
		expect(parseSettingsPatch(DEFAULT_SETTINGS, { hintDuration: 500 }).isOk()).toBe(true);
	});
	it('parses numeric drafts completely and preserves declared units', () => {
		for (const raw of ['', ' ', '-1', 'NaN', 'Infinity', '2x', '1e3', '1.00001'])
			expect(parseNumericDraft('hintDuration', raw).isErr()).toBe(true);
		expect(parseNumericDraft('hintDuration', '0.5')._unsafeUnwrap()).toBe(500);
		expect(parseNumericDraft('hintDuration', '0.6')._unsafeUnwrap()).toBe(600);
		expect(parseNumericDraft('hintCooldown', '0')._unsafeUnwrap()).toBe(0);
		expect(parseNumericDraft('turnsPerReward', '1.5').isErr()).toBe(true);
		expect(parseNumericDraft('rewardDisplayDurationMs', '0').isErr()).toBe(true);
	});
});

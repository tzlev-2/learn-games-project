<script lang="ts">
	import { LearningPanel } from 'learning-kit';
	import { learning } from '$lib/stores/learning';
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { SettingRow, CardsIcon, BrainIcon, GamepadIcon, SettingsIcon, GiftIcon, type GameSettingsScope } from 'learn-booster-kit';
	import { useGameSettingsSaveStatus } from 'learn-booster-kit/ui/components/GameSettingsPage.svelte';
	import { settingsHandle } from '$lib/stores/settings.svelte';
	import type { LottoSettingsData } from '$lib/stores/settings-schema';
	import { language } from '$lib/services/language';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import ContentSettingsFields from './ContentSettingsFields.svelte';

	let { scope }: { scope: GameSettingsScope } = $props();
	const text = language.settings;
	const reportSave = useGameSettingsSaveStatus();
	let effective = $state.raw(settingsHandle.get());
	let general = $state.raw(settingsHandle.getGeneral());
	let saveError = $state(false);
	const values = $derived(scope === 'general' ? general : effective);
	onMount(() => settingsHandle.subscribe((next) => {
		effective = next;
		general = settingsHandle.getGeneral();
	}));
	function update(patch: Partial<LottoSettingsData>) {
		saveError = reportSave(settingsHandle.set(patch, scope)).isErr();
	}
</script>

{#snippet checkbox(key: 'enableDeselect' | 'hideMatchedCards' | 'autoNextRound' | 'autoBooster', label: string)}
	<SettingRow {label} {key} settings={settingsHandle} bare secondary>
		{#snippet control()}
			<input type="checkbox" aria-label={label} checked={values[key]}
				onchange={(event) => update({ [key]: event.currentTarget.checked })} />
		{/snippet}
	</SettingRow>
{/snippet}

{#snippet range(key: 'pairCount' | 'feedbackDurationSec' | 'totalRounds', label: string, min: number, max: number, step = 1, description?: string)}
	<SettingRow {label} {description} {key} settings={settingsHandle} bare wide>
		{#snippet control()}
			<div class="range-control">
				<input type="range" {min} {max} {step} aria-label={label} value={values[key]}
					oninput={(event) => update({ [key]: event.currentTarget.valueAsNumber })} />
				<span class="range-value">{values[key]}</span>
			</div>
		{/snippet}
	</SettingRow>
{/snippet}

<div class="settings-container" dir="rtl">
	<LearningPanel tracker={learning} />
	<section class="section">
		<h2><GamepadIcon size={20} />{text.gameMode}</h2>
		<SettingRow label={text.gameMode} key="gameMode" settings={settingsHandle} bare wide>
			{#snippet control()}
				<SegmentedControl options={[{ id: 'lotto', label: text.lotto, icon: CardsIcon }, { id: 'memory', label: text.memory, icon: BrainIcon }]}
					value={values.gameMode} onchange={(id) => update({ gameMode: id as LottoSettingsData['gameMode'] })} />
				<p class="mode-description">{values.gameMode === 'memory' ? text.memoryDescription : text.lottoDescription}</p>
			{/snippet}
		</SettingRow>
	</section>

	<ContentSettingsFields {scope} />

	<section class="section">
		<h2><SettingsIcon size={20} />{text.gameSettings}</h2>
		<div class="grid-2">
			{@render range('pairCount', text.pairCount(values.pairCount), 2, 20)}
			<div class="setting-group">
				{#if values.gameMode !== 'memory'}{@render checkbox('enableDeselect', text.enableDeselect)}{/if}
				{@render checkbox('hideMatchedCards', text.hideMatchedCards)}
			</div>
			{@render range('feedbackDurationSec', text.feedbackDuration(values.feedbackDurationSec), 1, 5, 0.5, text.feedbackHint)}
		</div>
	</section>

	<section class="section">
		<h2><GiftIcon size={20} />{text.gameFlow}</h2>
		<div class="grid-2">
			<div class="setting-group">
				<SettingRow label={text.loopMode} key="loopMode" settings={settingsHandle} bare wide>
					{#snippet control()}
						<SegmentedControl options={[{ id: 'finite', label: text.finite }, { id: 'infinite', label: text.infinite }]}
							value={values.loopMode} onchange={(id) => update({ loopMode: id as LottoSettingsData['loopMode'] })} />
					{/snippet}
				</SettingRow>
				{@render range('totalRounds', values.loopMode === 'infinite' ? text.rewardEvery : text.totalRounds, 1, 10)}
				{@render checkbox('autoNextRound', text.autoNextRound)}
			</div>
			<div class="setting-group">
				<SettingRow label={text.boosterEnabled} key="boosterEnabled" settings={settingsHandle} bare>
					{#snippet control()}
						<div class="toggle-wrapper">
							<span class="toggle-status">{values.boosterEnabled ? text.enabled : text.disabled}</span>
							<button type="button" dir="ltr" role="switch" aria-label={text.boosterEnabled} aria-checked={values.boosterEnabled}
								class="toggle-button" class:active={values.boosterEnabled} onclick={() => update({ boosterEnabled: !values.boosterEnabled })}>
								<span class="toggle-thumb" class:active={values.boosterEnabled}></span>
							</button>
						</div>
					{/snippet}
				</SettingRow>
				{#if values.boosterEnabled}
					<div transition:slide={{ duration: 200 }} class="booster-settings">{@render checkbox('autoBooster', text.autoBooster)}</div>
				{/if}
			</div>
		</div>
	</section>
	{#if saveError}<p role="alert">{text.saveError}</p>{/if}
</div>

<style>
	.settings-container { display: flex; flex-direction: column; gap: 24px; text-align: right; }
	.section { display: flex; flex-direction: column; gap: 24px; padding: 24px; background: white; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); }
	h2 { display: flex; align-items: center; gap: 8px; margin: 0; padding-block-end: 8px; border-block-end: 1px solid #e2e8f0; color: #1e293b; font-size: 20px; font-weight: 700; }
	.mode-description { margin: 0; margin-block-start: 8px; font-size: 14px; line-height: 20px; color: #64748b; text-align: center; }
	.grid-2 { display: grid; grid-template-columns: 1fr; gap: 32px; }
	@media (min-width: 768px) { .grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	.setting-group { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
	.range-control { display: flex; align-items: center; gap: 16px; }
	input[type="range"] { width: 100%; height: 8px; background: #c7d2fe; border-radius: 8px; appearance: none; accent-color: #4f46e5; cursor: pointer; }
	.range-value { min-width: 2rem; font-weight: 700; color: #4f46e5; text-align: center; }
	input[type="checkbox"] { width: 20px; height: 20px; border-radius: 4px; accent-color: #4f46e5; }
	.toggle-wrapper { display: flex; align-items: center; gap: 8px; }
	.toggle-status { font-size: 14px; color: #64748b; }
	.toggle-button { position: relative; display: inline-flex; align-items: center; width: 44px; height: 24px; border: 0; border-radius: 9999px; background: #e2e8f0; transition: background-color 150ms; }
	.toggle-button.active { background: #2563eb; }
	.toggle-thumb { position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 9999px; background: white; box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); transition: left 200ms; }
	.toggle-thumb.active { left: 24px; }
	.booster-settings { display: flex; flex-direction: column; gap: 16px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; }
	input:focus-visible, button:focus-visible { outline: 2px solid var(--theme-brand-primary); outline-offset: 2px; }
	[role="alert"] { color: var(--theme-panel-text); }
</style>

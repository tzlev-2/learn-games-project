<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { AxisSelector, SettingRow, PaletteIcon, LettersIcon, ShapesIcon, BookOpenIcon, type GameSettingsScope, type ProviderSelection } from 'learn-booster-kit';
	import { useGameSettingsSaveStatus } from 'learn-booster-kit/ui/components/GameSettingsPage.svelte';
	import { settingsHandle } from '$lib/stores/settings.svelte';
	import { lottoContent } from '$lib/content';
	import { language } from '$lib/services/language';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import type { LottoSettingsData } from '$lib/stores/settings-schema';

	let { scope }: { scope: GameSettingsScope } = $props();
	const text = language.settings;
	const reportSave = useGameSettingsSaveStatus();
	let effective = $state.raw(settingsHandle.get());
	let general = $state.raw(settingsHandle.getGeneral());
	let saveError = $state(false);
	const values = $derived(scope === 'general' ? general : effective);
	const currentProvider = $derived(lottoContent.getProvider(values.contentProviderId));
	const currentSettings = $derived({ ...currentProvider.getDefaultSettings?.(), ...values.contentSettings[currentProvider.id] });
	const currentSelection = $derived(values.contentSelections[currentProvider.id] ?? currentProvider.getDefaultSelection());
	const enforceAxisMinimum = $derived(currentProvider.selectionAxes.some((axis) => axis.minSelected !== undefined));
	const SettingsComponent = $derived(currentProvider.settingsComponent);
	const providerIcons: Record<string, Component<{ size?: number }>> = {
		letters: LettersIcon,
		shapes: ShapesIcon,
		reading: BookOpenIcon
	};
	const providerOptions = lottoContent.providers.map((provider) => ({
		id: provider.id,
		label: provider.displayName,
		icon: providerIcons[provider.id] ?? provider.icon
	}));

	onMount(() => settingsHandle.subscribe((next) => {
		effective = next;
		general = settingsHandle.getGeneral();
	}));
	function update(patch: Partial<LottoSettingsData>) {
		saveError = reportSave(settingsHandle.set(patch, scope)).isErr();
	}
	function updateSelection(selection: ProviderSelection) {
		update({ contentSelections: { ...values.contentSelections, [currentProvider.id]: selection } });
	}
	function updateProviderSettings(patch: Record<string, unknown>) {
		update({ contentSettings: { ...values.contentSettings,
			[currentProvider.id]: { ...values.contentSettings[currentProvider.id], ...patch } } });
	}
</script>

<section class="section">
	<h2><PaletteIcon size={20} />{text.content}</h2>
	<SettingRow label={text.contentType} key="contentProviderId" settings={settingsHandle} bare wide>
		{#snippet control()}
			<SegmentedControl options={providerOptions}
				value={values.contentProviderId} onchange={(id) => update({ contentProviderId: lottoContent.resolveProviderId(id) })} />
		{/snippet}
	</SettingRow>
	<SettingRow label={text.contentSelections} key="contentSelections" settings={settingsHandle} bare wide>
		{#snippet control()}
			<AxisSelector axes={currentProvider.selectionAxes} selection={currentSelection} onchange={updateSelection}
				labels={language.content.selector} itemMinWidth="4rem" enforceMinSelected={enforceAxisMinimum}
				defaultSelection={enforceAxisMinimum ? currentProvider.getDefaultSelection() : undefined} />
		{/snippet}
	</SettingRow>
	{#if SettingsComponent}
		<SettingRow label={text.contentSettings} key="contentSettings" settings={settingsHandle} bare wide>
			{#snippet control()}<SettingsComponent settings={currentSettings} onSettingsUpdate={updateProviderSettings} />{/snippet}
		</SettingRow>
	{/if}
	{#if saveError}<p role="alert">{text.saveError}</p>{/if}
</section>

<style>
	.section { display: flex; flex-direction: column; gap: 24px; padding: 24px; background: white; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 2px rgb(0 0 0 / 0.05); }
	h2 { display: flex; align-items: center; gap: 8px; margin: 0; padding-block-end: 8px; border-block-end: 1px solid #e2e8f0; color: #1e293b; font-size: 20px; font-weight: 700; }
	[role="alert"] { color: var(--theme-panel-text); }
</style>

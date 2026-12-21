<script lang="ts">
	import { slide } from 'svelte/transition';
	import NumericSettingsInput from './NumericSettingsInput.svelte';
	import { settingsSaveErrorMessage } from 'learn-booster-kit/ui/components/save-feedback.ts';
	import { useGameSettingsSaveStatus } from 'learn-booster-kit/ui/components/GameSettingsPage.svelte';
	import { fromStore } from 'svelte/store';
	import { SettingRow, type GameSettingsScope } from 'learn-booster-kit';
	import { settings, settingsHandle } from '$lib/stores/settings.svelte';
	import { type Settings, settingsFields } from '$lib/stores/settings-schema';
	type EditableSetting = keyof typeof settingsFields;
	import { language } from '$lib/services/language';

	const controlPrefix = $props.id();
	let { scope }: { scope: GameSettingsScope } = $props();
	const current = fromStore(settingsHandle);
	const reportSaved = useGameSettingsSaveStatus();
	let saveError = $state(false);
	let saveErrorText = $state('');
	const values = $derived.by(() => {
		const effective = current.current;
		return scope === 'general' ? settingsHandle.getGeneral() : effective;
	});

	function update<K extends keyof Settings>(key: K, value: Settings[K]) {
		const result = reportSaved(settingsHandle.set({ [key]: value }, scope));
		saveError = result.isErr();
		saveErrorText = result.isErr() ? settingsSaveErrorMessage(result.error) : '';
	}

	function reset() {
		const result = reportSaved(settings.reset(scope));
		saveError = result.isErr();
		saveErrorText = result.isErr() ? settingsSaveErrorMessage(result.error) : '';
	}
</script>

{#snippet field(key: EditableSetting, secondary = false, small = false)}
	{@const controlId = typeof values[key] === 'boolean' ? controlPrefix + '-' + key : undefined}
	<SettingRow
		{controlId}
		{...language.settingsFields[key]}
		{key}
		settings={settingsHandle}
		bare={true}
		{secondary}
	>
		{#snippet control()}
			{#if key === 'wordDisplayMode'}
				<select
					aria-label={language.settingsFields[key].label}
					value={values.wordDisplayMode}
					onchange={(event) =>
						update('wordDisplayMode', event.currentTarget.value as Settings['wordDisplayMode'])}
				>
					{#each Object.entries(language.wordDisplayOptions) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			{:else if key === 'virtualKeyboardMode'}
				<select
					aria-label={language.settingsFields[key].label}
					value={values.virtualKeyboardMode}
					onchange={(event) =>
						update(
							'virtualKeyboardMode',
							event.currentTarget.value as Settings['virtualKeyboardMode']
						)}
				>
					{#each Object.entries(language.keyboardOptions) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			{:else if key === 'cardRepetitions'}
				<select
					aria-label={language.settingsFields[key].label}
					value={values.cardRepetitions}
					onchange={(event) =>
						update(
							'cardRepetitions',
							Number(event.currentTarget.value) as Settings['cardRepetitions']
						)}
				>
					{#each [1, 2, 3, 5, 10, 0] as value (value)}
						<option {value}>{value === 0 ? language.unlimited : value}</option>
					{/each}
				</select>
			{:else if key === 'hintDuration' || key === 'hintCooldown'}
				<NumericSettingsInput
					field={key}
					value={values[key]}
					label={language.settingsFields[key].label}
					oncommit={(value) => update(key, value)}
				/>
			{:else}
				<button
					type="button"
					id={controlId}
					role="switch"
					aria-checked={values[key]}
					aria-label={key === 'hintEnabled'
						? language.hintToggleLabel
						: key === 'boosterEnabled'
							? language.boosterToggleLabel
							: language.settingsFields[key].label}
					class="toggle"
					class:small
					class:enabled={values[key]}
					dir="ltr"
					onclick={() => update(key, !values[key])}
				>
					<span></span>
				</button>
			{/if}
		{/snippet}
	</SettingRow>
{/snippet}

<div class="settings-controls space-y-6" data-booster-enabled={values.boosterEnabled} dir="rtl">
	{#if saveError}<p role="alert">{saveErrorText}</p>{/if}
	<button type="button" class="reset" onclick={reset}>{language.resetSettings}</button>
	{@render field('beginnerMode')}
	{@render field('wordDisplayMode')}
	{#if values.wordDisplayMode === 'hidden'}
		<div
			transition:slide={{ duration: 300, axis: 'y' }}
			class="border-t border-slate-100 pt-4 mt-4 mb-4"
		>
			<div class="mb-4">{@render field('hintEnabled')}</div>
			{#if values.hintEnabled}
				<div
					transition:slide={{ duration: 300, axis: 'y' }}
					class="ps-2 space-y-4 border-s-2 border-slate-200 ms-2 bg-slate-50/50 p-2 rounded-e-lg"
				>
					{@render field('hintDuration', true)}
					{@render field('hintCooldown', true)}
				</div>
			{/if}
		</div>
	{/if}
	{@render field('highlightCurrentChar')}
	{@render field('errorFeedback')}
	{@render field('speakLetters')}
	<div class="border-t border-slate-100 pt-4 mt-4">{@render field('cardRepetitions')}</div>
	<div class="border-t border-slate-100 pt-4 mt-4">{@render field('virtualKeyboardMode')}</div>
	<div class="border-t border-slate-100 pt-2 mt-4">
		<div class="py-4">{@render field('boosterEnabled')}</div>
		{#if values.boosterEnabled}
			<div transition:slide={{ duration: 300, axis: 'y' }}>
				<div class="py-2 ps-4 border-t border-slate-100/50">
					{@render field('autoBoosterLoop', true, true)}
				</div>
			</div>
		{/if}
	</div>
</div>

<style>
	select,
	:global(.numeric-setting-input) {
		padding: 4px 12px;
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		background: #f1f5f9;
		color: #334155;
		font: inherit;
		font-weight: 500;
		max-width: 100%;
	}
	select:focus-visible,
	:global(.numeric-setting-input):focus-visible,
	button:focus-visible {
		outline: 2px solid #3b82f6;
		outline-offset: 2px;
	}
	:global(.numeric-setting-input) {
		width: 80px;
		background: #fff;
		text-align: center;
	}
	.toggle {
		position: relative;
		display: inline-flex;
		align-items: center;
		width: 44px;
		height: 24px;
		border: 0;
		border-radius: 9999px;
		background: #e2e8f0;
		cursor: pointer;
		transition: background-color 150ms;
	}
	.toggle.enabled {
		background: #2563eb;
	}
	.toggle span {
		position: absolute;
		top: 4px;
		left: 4px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
		transition: left 200ms;
	}
	.toggle.enabled span {
		left: 24px;
	}
	.toggle.small {
		width: 36px;
		height: 20px;
	}
	.toggle.small span {
		width: 12px;
		height: 12px;
	}
	.toggle.small.enabled span {
		left: 20px;
	}
	.reset {
		padding: 8px 16px;
		border: 1px solid #e2e8f0;
		border-radius: 8px;
		background: #f8fafc;
		color: #475569;
		cursor: pointer;
	}
</style>

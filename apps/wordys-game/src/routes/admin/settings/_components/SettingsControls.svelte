<script lang="ts">
	import { onMount } from 'svelte';
	import { settings } from '$lib/stores/settings.svelte';
	import { parseNumericDraft, type SettingsKey } from '$lib/stores/settings-schema';
	import { language } from '$lib/services/language';
	import BoosterSettings from './BoosterSettings.svelte';
	import ToggleSettings from './ToggleSettings.svelte';
	import SettingsSwitch from './SettingsSwitch.svelte';
	const text = language.settings;
	let message = $state('');
	let drafts = $state({ hintDuration: '', hintCooldown: '' });
	let fieldErrors = $state({ hintDuration: '', hintCooldown: '' });
	onMount(() => {
		// הילד עולה לפני ה־layout; טעינה אידמפוטנטית קודמת לאתחול הטיוטות בלבד.
		const loaded = settings.load();
		const snapshot = loaded.isOk() ? loaded.value : settings.snapshot;
		drafts.hintDuration = String(snapshot.hintDuration / 1000);
		drafts.hintCooldown = String(snapshot.hintCooldown);
	});
	function setSetting(key: SettingsKey, input: unknown) {
		const result = settings.set(key, input);
		message = result.isErr()
			? result.error.kind === 'validation'
				? text.invalid
				: text.storageError
			: '';
	}
	function selectSetting(key: SettingsKey, element: HTMLSelectElement) {
		setSetting(key, key === 'cardRepetitions' ? Number(element.value) : element.value);
		element.value = String(settings.snapshot[key]);
	}
	function numeric(field: 'hintDuration' | 'hintCooldown', raw: string) {
		drafts[field] = raw;
		const parsed = parseNumericDraft(field, raw);
		if (parsed.isErr()) {
			fieldErrors[field] = text.invalid;
			return;
		}
		const saved = settings.set(field, parsed.value);
		fieldErrors[field] = saved.isErr() ? text.storageError : '';
	}
</script>

<div class="settings-controls" dir="rtl">
	{#if settings.readOnly}<p role="alert">
			{settings.error?.kind === 'backup' ? text.backupFailed : text.recovery}
		</p>{:else if settings.warnings.length}<p role="status">{text.repaired}</p>{/if}
	{#if message}<p role="alert">{message}</p>{/if}
	<fieldset disabled={settings.readOnly}>
		<ToggleSettings />
		<label class="setting-row"
			><span><strong>{text.wordDisplayMode}</strong><small>{text.displayDescription}</small></span>
			<select
				aria-label={text.wordDisplayMode}
				value={settings.wordDisplayMode}
				onchange={(event) => selectSetting('wordDisplayMode', event.currentTarget)}
			>
				<option value="hidden">{text.hidden}</option><option value="letters">{text.letters}</option
				><option value="word">{text.word}</option>
			</select>
		</label>
		{#if settings.wordDisplayMode === 'hidden'}
			<label class="setting-row"
				><strong>{text.hintEnabled}</strong><SettingsSwitch
					checked={settings.hintEnabled}
					onchange={(event) => setSetting('hintEnabled', event.currentTarget.checked)}
				/></label
			>
			{#if settings.hintEnabled}
				{#each ['hintDuration', 'hintCooldown'] as rawField (rawField)}
					{@const field = rawField === 'hintDuration' ? 'hintDuration' : 'hintCooldown'}
					<label class="setting-row"
						><strong>{text[field]}</strong><input
							type="text"
							inputmode="decimal"
							value={drafts[field]}
							aria-invalid={!!fieldErrors[field]}
							aria-describedby={fieldErrors[field] ? `${field}-error` : undefined}
							oninput={(event) => {
								drafts[field] = event.currentTarget.value;
							}}
							onchange={(event) => numeric(field, event.currentTarget.value)}
						/></label
					>
					{#if fieldErrors[field]}<p id={`${field}-error`} role="alert">
							{fieldErrors[field]}
						</p>{/if}
				{/each}
			{/if}
		{/if}
		<label class="setting-row"
			><span
				><strong>{text.cardRepetitions}</strong><small>{text.repetitionsDescription}</small></span
			>
			<select
				aria-label={text.cardRepetitions}
				value={settings.cardRepetitions}
				onchange={(event) => selectSetting('cardRepetitions', event.currentTarget)}
			>
				{#each [1, 2, 3, 5, 10] as count (count)}<option value={count}>{count}</option
					>{/each}<option value={0}>{text.unlimited}</option>
			</select>
		</label>
		<label class="setting-row"
			><span
				><strong>{text.virtualKeyboardMode}</strong><small>{text.keyboardDescription}</small></span
			>
			<select
				aria-label={text.virtualKeyboardMode}
				value={settings.virtualKeyboardMode}
				onchange={(event) => selectSetting('virtualKeyboardMode', event.currentTarget)}
			>
				<option value="none">{text.none}</option><option value="full">{text.full}</option><option
					value="focused">{text.focused}</option
				>
			</select>
		</label>
	</fieldset>
	<BoosterSettings />
</div>

<style>
	.settings-controls {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	:global(.settings-controls fieldset) {
		min-inline-size: 0;
		padding: 0;
		border: 0;
	}
	:global(.settings-controls .setting-row) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-block: 0.5rem;
		border-block-end: 1px solid #f1f5f9;
	}
	:global(.settings-controls .setting-row > span) {
		flex: 1 1 12rem;
		min-inline-size: 0;
	}
	:global(.settings-controls strong) {
		display: block;
		color: #1e293b;
		overflow-wrap: anywhere;
	}
	:global(.settings-controls small) {
		display: block;
		color: #64748b;
		margin-block-start: 0.25rem;
	}
	:global(.settings-controls input:not([type='checkbox'])),
	:global(.settings-controls select) {
		max-inline-size: 100%;
		min-inline-size: 0;
		border: 1px solid #cbd5e1;
		border-radius: 0.5rem;
		padding: 0.375rem 0.75rem;
		font-size: 0.875rem;
		line-height: 1.25rem;
		background: #f8fafc;
	}
	:global(.settings-controls input:not([type='checkbox'])),
	:global(.settings-controls select) {
		inline-size: auto;
	}
	:global(.settings-controls input:not([type='checkbox'])) {
		inline-size: min(100%, 20rem);
	}
	:global(.settings-controls input[inputmode]) {
		inline-size: calc(8ch + 1.5rem + 2px);
	}
	:global(.settings-controls .setting-row:has(.settings-switch)) {
		cursor: pointer;
	}
	:global(.settings-controls .staff-preview) {
		min-block-size: 0;
		padding: 0.5rem 0.75rem;
		font-size: 0.875rem;
		font-weight: 500;
		border-radius: 0.5rem;
		background: #eff6ff;
		color: #2563eb;
	}
	:global(.settings-controls input[aria-invalid='true']) {
		border: 2px solid #dc2626;
	}
	:global(.settings-controls p[role='alert']) {
		color: #b91c1c;
		overflow-wrap: anywhere;
	}
</style>

<script lang="ts">
	import { settings } from '$lib/stores/settings.svelte';
	import { language } from '$lib/services/language';
	import SettingsSwitch from './SettingsSwitch.svelte';
	const text = language.settings;
	let message = $state('');
	const toggles: {
		key:
			| 'beginnerMode'
			| 'highlightCurrentChar'
			| 'errorFeedback'
			| 'speakLetters'
			| 'boosterEnabled'
			| 'autoBoosterLoop'
			| 'hintEnabled';
		label: string;
		description: string;
	}[] = [
		{ key: 'beginnerMode', label: text.beginnerMode, description: text.beginnerDescription },
		{
			key: 'highlightCurrentChar',
			label: text.highlightCurrentChar,
			description: text.highlightDescription
		},
		{ key: 'errorFeedback', label: text.errorFeedback, description: text.errorDescription },
		{ key: 'speakLetters', label: text.speakLetters, description: text.speakDescription },
		{ key: 'boosterEnabled', label: text.boosterEnabled, description: text.boosterDescription },
		{ key: 'autoBoosterLoop', label: text.autoBoosterLoop, description: text.loopDescription }
	];
</script>

{#each toggles as toggle (toggle.key)}
	<label class="setting-row">
		<span><strong>{toggle.label}</strong><small>{toggle.description}</small></span>
		<SettingsSwitch
			checked={settings.snapshot[toggle.key]}
			aria-label={toggle.label}
			onchange={(event) => {
				const saved = settings.set(toggle.key, event.currentTarget.checked);
				message = saved.isErr() ? text.storageError : '';
				event.currentTarget.checked = settings.snapshot[toggle.key];
			}}
		/>
	</label>
{/each}
{#if message}<p role="alert">{message}</p>{/if}

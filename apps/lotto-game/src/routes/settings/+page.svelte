<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { GameSettingsPage, boosterService, configStore } from 'learn-booster-kit';
	import { settingsHandle } from '$lib/stores/settings.svelte';
	import { initializeBooster } from '$lib/services/booster-init';
	import { language } from '$lib/services/language';
	import SettingsControls from './_components/SettingsControls.svelte';

	let ready = $state(false);
	let initializationError = $state(false);
	onMount(() => {
		let mounted = true;
		void initializeBooster().then(() => { if (mounted) ready = true; })
			.catch(() => { if (mounted) initializationError = true; });
		return () => { mounted = false; };
	});
</script>

{#if initializationError}
	<p class="initialization-message" role="alert">{language.settingsPage.initializationError}</p>
{:else if !ready}
	<p class="initialization-message" role="status">{language.settingsPage.loading}</p>
{:else}
	<div class="settings-page">
		<GameSettingsPage title={language.settingsPage.title}
			basePath={base}
			hideTurnsPerReward={true}
			onBack={() => void goto(`${base}/`)} settings={settingsHandle} config={$configStore}
			handleShowVideo={(config) => void boosterService.triggerReward(undefined, config)}>
			{#snippet gameSection(scope)}<SettingsControls {scope} />{/snippet}
		</GameSettingsPage>
	</div>
{/if}

<style>
	.settings-page { min-height: 0; height: 100%; overflow: hidden; background: var(--theme-surface-base); }
	.settings-page :global(.settings-panel) { max-width: 42rem; }
	.settings-page :global(.settings-panel > header h1) { font-size: 1.875rem; line-height: 2.25rem; font-weight: 700; color: #1e293b; }
	.settings-page :global(.back) { background: var(--theme-brand-secondary); color: white; border-radius: 0.75rem; box-shadow: var(--theme-shadow-elevated); }
	/* שורות הלוטו נשארות בשתי עמודות; סימון פרופיל עובר שורה בתוך התא. */
	.settings-page :global(.settings-container .setting-row .heading) { flex-wrap: wrap; }
	.settings-page :global(.settings-container .setting-row strong) { min-width: 0; flex: 1 1 auto; }
	.initialization-message { padding: 1.5rem; text-align: center; color: var(--theme-text-primary); }
</style>

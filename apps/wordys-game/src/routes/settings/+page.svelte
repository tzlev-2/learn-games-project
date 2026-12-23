<script lang="ts">
	import { typingRows } from 'learning-evaluators';
	import TypingReport from './_components/TypingReport.svelte';
	import { LearningPanel } from 'learning-kit';
	import { learning } from '$lib/stores/learning';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import { appPath, localPath } from '$lib/navigation/app-path';
	import { parseReturnTarget } from '$lib/navigation/return-target';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { GameSettingsPage, boosterService, configStore } from 'learn-booster-kit';
	import { settingsHandle } from '$lib/stores/settings.svelte';
	import { initializeBooster } from '$lib/services/booster-init';
	import { language } from '$lib/services/language';
	import AdminShell from '$lib/components/AdminShell.svelte';
	import NumericSettingsInput from './_components/NumericSettingsInput.svelte';
	import DeviceSettings from './_components/DeviceSettings.svelte';
	import SettingsControls from './_components/SettingsControls.svelte';

	const navigation = useNavigation();
	const returnResult = $derived(
		parseReturnTarget(
			localPath(page.url.searchParams.get('returnUrl') ?? '/select'),
			page.url.origin
		)
	);
	let ready = $state(false);
	let initializationError = $state(false);
	onMount(() => {
		let mounted = true;
		void initializeBooster()
			.then(() => {
				if (mounted) ready = true;
			})
			.catch(() => {
				if (mounted) initializationError = true;
			});
		return () => {
			mounted = false;
		};
	});
</script>

<svelte:head><title>{language.gameSettings}</title></svelte:head>

<AdminShell>
	<div class="wd-settings bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
		{#if initializationError}
			<p role="alert">{language.settingsInitError}</p>
		{:else if !ready}
			<p role="status">{language.loadingSettings}</p>
		{:else}
			<GameSettingsPage
				basePath={base}
				title={language.generalSettings}
				onBack={() =>
					void navigation.go(appPath(returnResult.isOk() ? returnResult.value : '/select'))}
				settings={settingsHandle}
				config={$configStore}
				handleShowVideo={(config) => void boosterService.triggerReward(undefined, config)}
			>
				{#snippet boosterInput(props)}
					<NumericSettingsInput {...props} />
				{/snippet}
				{#snippet gameSection(scope)}
					<DeviceSettings />
					<LearningPanel tracker={learning}>
						{#snippet eventDetails(events)}
							<TypingReport rows={typingRows(events)} />
						{/snippet}
					</LearningPanel>
					<small>{language.typing.notice}</small>
					<SettingsControls {scope} />
				{/snippet}
			</GameSettingsPage>
		{/if}
	</div>
</AdminShell>

<style>
	/* מעטפת הניהול והכרטיס הלבן המקוריים; הקיט מספק פרופילים ודריסות. */
	.wd-settings {
		--theme-panel-text: #1e293b;
		--theme-panel-text-muted: #64748b;
		--theme-panel-card-bg: #fff;
		--theme-panel-field-bg: #f1f5f9;
		--theme-panel-field-text: #334155;
	}
	.wd-settings :global(.game-settings-page) {
		height: auto;
		padding: 0;
		overflow: visible;
		font-size: 16px;
		line-height: 24px;
	}
	.wd-settings :global(.settings-panel) {
		max-width: none;
		gap: 24px;
	}
	.wd-settings :global(.settings-panel > header h1) {
		font-size: 20px;
		line-height: 28px;
		font-weight: 600;
		color: #334155;
	}
	.wd-settings :global(.setting-row .heading) {
		flex-wrap: wrap;
	}
	.wd-settings :global(.setting-row strong) {
		min-width: 0;
		flex: 1 1 auto;
		font-size: 16px;
		line-height: 24px;
	}
	.wd-settings :global(.setting-row.secondary strong) {
		font-weight: 500;
	}
	.wd-settings :global(.setting-row .copy) {
		display: grid;
		gap: 4px;
	}
	.wd-settings :global(.booster-section) {
		margin-top: -24px;
		padding-inline-start: 16px;
	}
	.wd-settings:has(:global(.settings-controls[data-booster-enabled='false']))
		:global(.booster-section) {
		display: none;
	}
	/* פקדי המחזק נמשכים מתחת לקבוצת החיזוקים המקורית, ללא כרטיס נוסף. */
	.wd-settings :global(.booster-fields) {
		border: 0;
		padding: 0;
		background: transparent;
		gap: 0;
	}
	.wd-settings :global(.booster-fields > h2) {
		display: none;
	}
	.wd-settings :global(.field-pair) {
		display: block;
	}
	.wd-settings :global(.booster-fields .form-field) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-rows: auto auto;
		align-items: center;
		column-gap: 16px;
		row-gap: 4px;
		padding-block: 8px;
		border-top: 1px solid rgb(241 245 249 / 0.5);
	}
	.wd-settings :global(.booster-fields .form-field > label) {
		grid-column: 1;
		grid-row: 1;
	}
	.wd-settings :global(.booster-fields .field-help) {
		grid-column: 1;
		grid-row: 2;
		font-size: 12px;
		line-height: 16px;
	}
	.wd-settings :global(.booster-fields .form-field > input),
	.wd-settings :global(.booster-fields .form-field > select) {
		grid-column: 2;
		grid-row: 1 / span 2;
		width: auto;
		max-width: 18rem;
		height: auto;
		min-height: 32px;
		padding: 4px 8px;
		font-size: 14px;
		line-height: 20px;
	}
	.wd-settings :global(.booster-fields .field-pair input) {
		width: 64px;
	}
	.wd-settings :global(.booster-fields .form-field:has(.url-field)) {
		grid-template-columns: minmax(0, 1fr);
		padding: 12px;
		border: 1px solid #f1f5f9;
		border-radius: 12px;
		background: rgb(248 250 252 / 0.5);
	}
	.wd-settings :global(.booster-fields .form-field > .url-field) {
		grid-column: 1;
		grid-row: auto;
		width: 100%;
		max-width: none;
		background: white;
	}
	.wd-settings :global(.booster-fields .preview-button) {
		width: fit-content;
		justify-self: end;
		padding: 8px 16px;
		border: 0;
		background: #eff6ff;
		color: #2563eb;
		font-size: 14px;
	}
	@media (max-width: 620px) {
		/* פקד עם אפשרות ארוכה אינו מרחיב את טופס המורה במסך צר. */
		.wd-settings :global(.game-section .setting-row) {
			flex-wrap: wrap;
		}
		.wd-settings :global(.game-section .setting-row .control) {
			max-width: 100%;
		}
		.wd-settings :global(.booster-fields .form-field) {
			grid-template-columns: minmax(0, 1fr);
		}
		.wd-settings :global(.booster-fields .form-field > input),
		.wd-settings :global(.booster-fields .form-field > select) {
			grid-column: 1;
			grid-row: auto;
			max-width: 100%;
		}
	}
</style>

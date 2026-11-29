<script lang="ts">
	import { onMount } from 'svelte';
	import { language } from '$lib/services/language';
	import {
		getAppsList,
		isFullyKiosk,
		type AppListItem,
		type Config,
		type ConfigOverrides
	} from 'learn-booster-kit';
	let { config, updateBooster } = $props<{
		config: Config;
		updateBooster: (patch: ConfigOverrides) => Promise<void>;
	}>();
	const text = language.settings;
	let appList = $state<AppListItem[]>([]);
	let loadingApps = $state(false);
	let message = $state('');
	onMount(() => {
		if (isFullyKiosk()) {
			loadingApps = true;
			void getAppsList()
				.then((apps) => {
					appList = apps;
				})
				.catch(() => {
					message = text.noApps;
				})
				.finally(() => {
					loadingApps = false;
				});
		}
	});
</script>

{#if config.rewardType === 'video'}
	<label class="setting-row"
		><strong>{text.videoSource}</strong><select
			id="video-source-select"
			value={config.video.source}
			onchange={(event) => {
				const value = event.currentTarget.value;
				if (value === 'local' || value === 'google-drive')
					void updateBooster({ video: { source: value } });
			}}
			><option value="local">{text.local}</option><option value="google-drive">{text.drive}</option
			></select
		></label
	>
	{#if config.video.source === 'google-drive'}<label class="setting-row"
			><strong>{text.folder}</strong><input
				id="gdrive-folder-input"
				type="url"
				dir="ltr"
				value={config.video.googleDriveFolderUrl ?? ''}
				placeholder={text.folderPlaceholder}
				onchange={(event) =>
					updateBooster({ video: { googleDriveFolderUrl: event.currentTarget.value } })}
			/></label
		>{/if}
{:else if config.rewardType === 'site'}
	<label class="setting-row"
		><strong>{text.siteUrl}</strong><input
			id="site-url-input"
			type="url"
			dir="ltr"
			value={config.booster.siteUrl}
			onchange={(event) => updateBooster({ booster: { siteUrl: event.currentTarget.value } })}
		/></label
	>
{:else}
	<label class="setting-row"
		><strong>{text.appPackage}</strong>
		{#if appList.length}<select
				id="app-selection"
				value={config.app.packageName}
				onchange={(event) => updateBooster({ app: { packageName: event.currentTarget.value } })}
				><option value="">{text.chooseApp}</option>{#each appList as app (app.package)}<option value={app.package}
						>{app.label}</option
					>{/each}</select
			>
		{:else}<input
				id="app-selection"
				value={config.app.packageName}
				dir="ltr"
				placeholder={text.packagePlaceholder}
				onchange={(event) => updateBooster({ app: { packageName: event.currentTarget.value } })}
			/>{/if}
	</label>
	{#if loadingApps}<p role="status">{text.loadingApps}</p>{:else if !appList.length}<p>
			{text.noApps}
		</p>{/if}
{/if}
{#if message}<p role="alert">{message}</p>{/if}

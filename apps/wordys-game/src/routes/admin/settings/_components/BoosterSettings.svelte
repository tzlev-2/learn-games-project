<script lang="ts">
	import { onMount } from 'svelte';
	import { settings } from '$lib/stores/settings.svelte';
	import { parseNumericDraft } from '$lib/stores/settings-schema';
	import { language } from '$lib/services/language';
	import RewardSourceSettings from './RewardSourceSettings.svelte';
	import {
		boosterService,
		configStore,
		updateConfigResult,
		loadVideoUrlsResult,
		Button,
		type Config,
		type ConfigOverrides
	} from 'learn-booster-kit';
	import { saveErrorMessage, mediaErrorDetail, changesVideoSource } from './booster-messages';
	const text = language.settings;
	let config = $state<Config>();
	let message = $state('');
	// שגיאת טעינת סרטונים נפרדת משמירת ההגדרה — ההגדרה נשמרת גם כשהיא מופיעה.
	let videoError = $state('');
	let pending = $state(false);
	let previewPending = $state(false);
	let fieldErrors = $state<Record<string, string>>({});
	let drafts = $state<Record<'turnsPerReward' | 'rewardDisplayDurationMs', string>>({
		turnsPerReward: '',
		rewardDisplayDurationMs: ''
	});
	onMount(() => {
		let active = true;
		let unsubscribe = () => {};
		let initializedDrafts = false;
		void boosterService
			.init()
			.then(() => {
				if (!active) return;
				unsubscribe = configStore.subscribe((value) => {
					config = value;
					if (!initializedDrafts) {
						drafts.turnsPerReward = String(value.turnsPerReward);
						drafts.rewardDisplayDurationMs = String(value.rewardDisplayDurationMs / 1000);
						initializedDrafts = true;
					}
				});
			})
			.catch(() => {
				if (active) message = text.storageError;
			});
		return () => {
			active = false;
			unsubscribe();
		};
	});
	async function updateBooster(patch: ConfigOverrides) {
		if (pending) return;
		pending = true;
		try {
			const result = await updateConfigResult(patch);
			message = result.isErr() ? saveErrorMessage(result.error.kind, text) : '';
			if (result.isOk() && changesVideoSource(patch)) void checkVideos(result.value);
		} catch (cause) {
			console.warn('[wordys] config update failed', cause);
			message = text.storageError;
		} finally {
			pending = false;
		}
	}
	async function checkVideos(saved: Config) {
		videoError = '';
		if (saved.rewardType !== 'video') return;
		const loaded = await loadVideoUrlsResult(saved);
		if (loaded.isErr()) videoError = text.videosFailed + mediaErrorDetail(loaded.error);
	}
	async function numeric(field: 'turnsPerReward' | 'rewardDisplayDurationMs', raw: string) {
		drafts[field] = raw;
		const parsed = parseNumericDraft(field, raw);
		if (parsed.isErr()) {
			fieldErrors[field] = text.invalid;
			return;
		}
		fieldErrors[field] = '';
		if (pending) return;
		pending = true;
		try {
			const result = await updateConfigResult({ [field]: parsed.value });
			if (result.isErr()) fieldErrors[field] = saveErrorMessage(result.error.kind, text);
		} catch {
			fieldErrors[field] = text.storageError;
		} finally {
			pending = false;
		}
	}
	async function preview() {
		if (previewPending || pending || !config) return;
		previewPending = true;
		try {
			const result = await boosterService.triggerRewardResult(undefined, config);
			message = result.isErr() ? text.previewFailed : '';
		} catch {
			message = text.previewFailed;
		} finally {
			previewPending = false;
		}
	}
</script>

<div class="settings-controls">
	{#if message}<p role="alert">{message}</p>{/if}
	{#if videoError}<p role="alert" class="video-error" dir="auto">{videoError}</p>{/if}
	{#if settings.boosterEnabled && config}
		<fieldset disabled={pending}>
			<label class="setting-row"
				><strong>{text.rewardType}</strong><select
					id="reward-type-select"
					value={config.rewardType}
					onchange={(event) => {
						const value = event.currentTarget.value;
						if (value === 'video' || value === 'app' || value === 'site')
							void updateBooster({ rewardType: value });
					}}
					><option value="video">{text.video}</option><option value="app">{text.app}</option><option
						value="site">{text.site}</option
					></select
				></label
			>
			<label class="setting-row"
				><span><strong>{text.turns}</strong><small>{text.turnsDescription}</small></span><input
					id="turns-input"
					type="text"
					inputmode="numeric"
					value={drafts.turnsPerReward}
					aria-invalid={!!fieldErrors.turnsPerReward}
					aria-describedby={fieldErrors.turnsPerReward ? 'turns-error' : undefined}
					oninput={(event) => {
						drafts.turnsPerReward = event.currentTarget.value;
					}}
					onchange={(event) => numeric('turnsPerReward', event.currentTarget.value)}
				/></label
			>
			{#if fieldErrors.turnsPerReward}<p id="turns-error" role="alert">
					{fieldErrors.turnsPerReward}
				</p>{/if}
			<label class="setting-row"
				><strong>{text.duration}</strong><input
					id="duration-input"
					type="text"
					inputmode="decimal"
					value={drafts.rewardDisplayDurationMs}
					aria-invalid={!!fieldErrors.rewardDisplayDurationMs}
					aria-describedby={fieldErrors.rewardDisplayDurationMs ? 'duration-error' : undefined}
					oninput={(event) => {
						drafts.rewardDisplayDurationMs = event.currentTarget.value;
					}}
					onchange={(event) => numeric('rewardDisplayDurationMs', event.currentTarget.value)}
				/></label
			>
			{#if fieldErrors.rewardDisplayDurationMs}<p id="duration-error" role="alert">
					{fieldErrors.rewardDisplayDurationMs}
				</p>{/if}
			<RewardSourceSettings {config} {updateBooster} />
		</fieldset>
		<Button size="sm" class="staff-preview" onclick={preview} disabled={pending || previewPending}
			>{text.example}</Button
		>
	{:else if settings.boosterEnabled}<p role="status">{text.loading}</p>{/if}
</div>

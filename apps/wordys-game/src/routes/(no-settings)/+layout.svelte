<script lang="ts">
	import { AdminGate, IconButton, SettingsIcon } from 'learn-booster-kit';
	import { page } from '$app/state';
	import { language } from '$lib/services/language';
	import { useSession } from '$lib/game/session-context';
	import { adminLink, parseReturnTarget } from '$lib/navigation/return-target';
	import { useNavigation } from '$lib/navigation/navigation-context';
	let { children } = $props();
	const session = useSession();
	const navigation = useNavigation();
	let navigationError = $state(false);
	function goToSettings() {
		const target = parseReturnTarget(page.url.pathname + page.url.search, page.url.origin);
		const safe = target.isOk() ? target.value : '/select';
		session.rememberReturn(safe);
		void navigation.go(adminLink('/admin/settings', safe), { pause: true }).then((result) => {
			navigationError = result.isErr() && result.error.kind === 'failed';
		});
	}
</script>

<div id="no-settings-layout">
	<div class="settings-navigation">
		<AdminGate onUnlock={goToSettings}>
			<IconButton label={language.settingsLabel} variant="floating" class="wd-navigation-button">
				{#snippet icon()}<SettingsIcon size={22} />{/snippet}
			</IconButton>
		</AdminGate>
	</div>
	{#if navigationError}<p role="alert">{language.game.navigationFailed}</p>{/if}
	{@render children()}
</div>

<style>
	.settings-navigation {
		position: absolute;
		inset-block-start: 1rem;
		inset-inline-end: 1rem;
		z-index: 40;
	}
</style>

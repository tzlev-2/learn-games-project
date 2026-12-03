<script lang="ts">
	import { AdminGate, IconButton, SettingsIcon } from 'learn-booster-kit';
	import { page } from '$app/state';
	import { appPath, localPath } from '$lib/navigation/app-path';
	import { language } from '$lib/services/language';
	import { useSession } from '$lib/game/session-context';
	import { adminLink, parseReturnTarget } from '$lib/navigation/return-target';
	import { useNavigation } from '$lib/navigation/navigation-context';
	interface Props {
		tooltipAlign?: 'start' | 'end';
	}
	let { tooltipAlign = 'start' }: Props = $props();
	const session = useSession();
	const navigation = useNavigation();
	let navigationError = $state(false);
	function goToSettings() {
		const target = parseReturnTarget(
			localPath(page.url.pathname) + page.url.search,
			page.url.origin
		);
		const safe = target.isOk() ? target.value : '/select';
		session.rememberReturn(safe);
		void navigation.go(appPath(adminLink('/settings', safe)), { pause: true }).then((result) => {
			navigationError = result.isErr() && result.error.kind === 'failed';
		});
	}
</script>

<AdminGate onUnlock={goToSettings} {tooltipAlign}>
	<IconButton label={language.settingsLabel} variant="floating" class="wd-navigation-button">
		{#snippet icon()}<SettingsIcon size={22} />{/snippet}
	</IconButton>
</AdminGate>
{#if navigationError}<p class="navigation-error" role="alert">
		{language.game.navigationFailed}
	</p>{/if}

<style>
	.navigation-error {
		position: absolute;
		inset-block-start: 100%;
		inset-inline: 0;
		padding: 0.5rem;
		background: white;
		color: #9a3412;
		z-index: 45;
	}
</style>

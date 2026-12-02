<script lang="ts">
	import { untrack } from 'svelte';
	import { provideSession } from '$lib/game/session-context';
	import type { SessionController } from '$lib/game/session-controller.svelte';
	import { provideNavigation } from '../navigation-context';
	import type { SessionNavigation } from '../session-navigation';
	import GamePage from '../../../routes/(no-settings)/game/[shelfId]/[boxId]/+page.svelte';
	import GameLayout from '../../../routes/(no-settings)/+layout.svelte';
	import AdminLayout from '../../../routes/admin/+layout.svelte';

	let { session, navigation, mode } = $props<{
		session: SessionController;
		navigation: SessionNavigation;
		mode: 'game' | 'admin';
	}>();
	untrack(() => {
		provideSession(session);
		provideNavigation(navigation);
	});
</script>

{#if mode === 'admin'}
	<AdminLayout><div></div></AdminLayout>
{:else}
	<GameLayout><GamePage /></GameLayout>
{/if}

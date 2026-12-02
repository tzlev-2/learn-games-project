<script lang="ts">
	import type { Snippet } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { appPath, localPath } from '$lib/navigation/app-path';
	import { useSession } from '$lib/game/session-context';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import { adminLink, parseReturnTarget } from '$lib/navigation/return-target';
	import { language } from '$lib/services/language';
	import { page } from '$app/state';
	import { fade } from 'svelte/transition';

	let { children }: { children: Snippet } = $props();

	const session = useSession();
	const navigation = useNavigation();
	let navigationError = $state(false);
	const returnResult = $derived(
		parseReturnTarget(
			localPath(page.url.searchParams.get('returnUrl') ?? session.lastReturnTarget),
			page.url.origin
		)
	);
	const returnTarget = $derived(returnResult.isOk() ? returnResult.value : '/select');
	afterNavigate(() => {
		session.rememberReturn(returnTarget);
		session.pause();
	});
	function returnToGame(event: MouseEvent) {
		if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
			return;
		event.preventDefault();
		void navigation.go(returnTarget).then((result) => {
			navigationError = result.isErr() && result.error.kind === 'failed';
		});
	}
	let activeTab = $derived(
		page.url.pathname.endsWith('/settings')
			? 'settings'
			: page.url.pathname.includes('/admin/shelves')
				? 'shelves'
				: 'content'
	);
</script>

<div class="min-h-screen bg-slate-50 p-8 font-sans" dir="rtl">
	<div class="max-w-4xl mx-auto space-y-8">
		<!-- Header -->
		<div class="flex items-center justify-between">
			<h1 class="text-3xl font-bold text-slate-800">{language.adminTitle}</h1>
			<a
				href={appPath(returnTarget)}
				onclick={returnToGame}
				class="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
			>
				{language.returnToGame}
			</a>
		</div>

		{#if returnResult.isErr()}<p role="alert">{language.game.returnInvalid}</p>{/if}
		{#if navigationError}<p role="alert">{language.game.navigationFailed}</p>{/if}
		<!-- Tabs -->
		<div class="flex space-x-4 space-x-reverse overflow-x-auto border-b border-slate-200">
			<a
				href={appPath(adminLink('/admin/shelves', returnTarget))}
				class="px-4 py-2 font-medium transition-colors border-b-2"
				class:text-orange-600={activeTab === 'shelves'}
				class:border-orange-600={activeTab === 'shelves'}
				class:text-slate-500={activeTab !== 'shelves'}
				class:border-transparent={activeTab !== 'shelves'}
				class:hover:text-slate-700={activeTab !== 'shelves'}
			>
				{language.manageShelves}
			</a>
			<a
				href={appPath(adminLink('/settings', returnTarget))}
				class="px-4 py-2 font-medium transition-colors border-b-2"
				class:text-orange-600={activeTab === 'settings'}
				class:border-orange-600={activeTab === 'settings'}
				class:text-slate-500={activeTab !== 'settings'}
				class:border-transparent={activeTab !== 'settings'}
				class:hover:text-slate-700={activeTab !== 'settings'}
			>
				{language.gameSettings}
			</a>
			<!-- הנתיב נפתר לפני צירוף השאילתה; טיפוסי הגרסה הנוכחית אינם מקבלים שאילתה ב-resolve. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={appPath(adminLink('/admin', returnTarget))}
				class="px-4 py-2 font-medium transition-colors border-b-2"
				class:text-orange-600={activeTab === 'content'}
				class:border-orange-600={activeTab === 'content'}
				class:text-slate-500={activeTab !== 'content'}
				class:border-transparent={activeTab !== 'content'}
				class:hover:text-slate-700={activeTab !== 'content'}
			>
				{language.contentTransfer.title}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>

		<!-- Content -->
		<div in:fade={{ duration: 200 }}>
			{@render children()}
		</div>
	</div>
</div>

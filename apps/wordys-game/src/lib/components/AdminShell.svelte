<script lang="ts">
	import type { Snippet } from 'svelte';
	import { base } from '$app/paths';
	import { language } from '$lib/services/language';
	import { page } from '$app/state';
	import { fade } from 'svelte/transition';

	let { children }: { children: Snippet } = $props();

	let activeTab = $derived(
		page.url.pathname.endsWith('/settings')
			? 'settings'
			: page.url.pathname.includes('/admin/shelves')
				? 'shelves'
				: 'words'
	);
</script>

<div class="min-h-screen bg-slate-50 p-8 font-sans" dir="rtl">
	<div class="max-w-4xl mx-auto space-y-8">
		<!-- Header -->
		<div class="flex items-center justify-between">
			<h1 class="text-3xl font-bold text-slate-800">{language.adminTitle}</h1>
			<a
				href={page.url.searchParams.get('returnUrl') || `${base}/`}
				class="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
			>
				{language.returnToGame}
			</a>
		</div>

		<!-- Tabs -->
		<div class="flex space-x-4 space-x-reverse border-b border-slate-200">
			<a
				href="{base}/admin/shelves{page.url.search.includes('returnUrl') ? page.url.search : ''}"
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
				href="{base}/settings{page.url.search.includes('returnUrl') ? page.url.search : ''}"
				class="px-4 py-2 font-medium transition-colors border-b-2"
				class:text-orange-600={activeTab === 'settings'}
				class:border-orange-600={activeTab === 'settings'}
				class:text-slate-500={activeTab !== 'settings'}
				class:border-transparent={activeTab !== 'settings'}
				class:hover:text-slate-700={activeTab !== 'settings'}
			>
				{language.gameSettings}
			</a>
		</div>

		<!-- Content -->
		<div in:fade={{ duration: 200 }}>
			{@render children()}
		</div>
	</div>
</div>

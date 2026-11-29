<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { language } from '$lib/services/language';
	import { useSession } from '$lib/game/session-context';
	import { adminLink, parseReturnTarget } from '$lib/navigation/return-target';
	import { useNavigation } from '$lib/navigation/navigation-context';
	let { children } = $props();
	const session = useSession();
	const navigation = useNavigation();
	let navigationError = $state(false);
	let returnResult = $derived(
		parseReturnTarget(
			page.url.searchParams.get('returnUrl') ?? session.lastReturnTarget,
			page.url.origin
		)
	);
	let returnTarget = $derived(returnResult.isOk() ? returnResult.value : '/select');
	let activeTab = $derived(
		page.url.pathname.startsWith('/admin/settings') ? 'settings' : 'shelves'
	);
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
</script>

<div class="admin-shell" dir="rtl">
	<div class="admin-content">
		<header>
			<h1>{language.admin.title}</h1>
			<a class="admin-return" href={returnTarget} onclick={returnToGame}
				>{language.admin.returnGame}</a
			>
		</header>
		{#if returnResult.isErr()}<p role="alert">{language.game.returnInvalid}</p>{/if}
		{#if navigationError}<p role="alert">{language.game.navigationFailed}</p>{/if}
		<nav aria-label={language.admin.title}>
			<a
				href={adminLink('/admin/shelves', returnTarget)}
				aria-current={activeTab === 'shelves' ? 'page' : undefined}>{language.admin.shelves}</a
			>
			<a
				href={adminLink('/admin/settings', returnTarget)}
				aria-current={activeTab === 'settings' ? 'page' : undefined}>{language.admin.settings}</a
			>
		</nav>
		{@render children()}
	</div>
</div>

<style>
	.admin-shell {
		min-block-size: 100svh;
		padding: clamp(1rem, 3vw, 2rem);
		background: #f8fafc;
	}
	.admin-content {
		max-inline-size: 56rem;
		margin-inline: auto;
		min-inline-size: 0;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-block-end: 1rem;
	}
	h1 {
		font-size: clamp(1.5rem, 4vw, 1.875rem);
		font-weight: 700;
		color: #1e293b;
	}
	a {
		display: inline-flex;
		align-items: center;
		padding: 0.5rem 1rem;
		border-radius: 0.5rem;
	}
	.admin-return {
		background: #e2e8f0;
		color: #334155;
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		border-block-end: 1px solid #e2e8f0;
		margin-block-end: 1rem;
	}
	.admin-shell :global(:is(a, button, input, select):focus-visible) {
		outline: 2px solid #ea580c;
		outline-offset: 2px;
	}
	nav a[aria-current='page'] {
		color: #ea580c;
		border-block-end: 2px solid #ea580c;
	}
</style>

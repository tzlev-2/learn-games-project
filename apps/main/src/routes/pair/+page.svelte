<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { createLetterDevice } from 'platform-client/device';
	import { language } from '$lib/services/language';

	const t = language.pair;
	const device = createLetterDevice();
	let token = $state('');
	let opened = '';

	function read() {
		const value = location.hash.slice(1);
		token = /^[0-9a-f]{64}$/.test(value) ? value : '';
	}
	onMount(() => {
		read();
		return device.connect();
	});
	$effect(() => {
		if (!device.loaded || device.busy || device.connected || !token || opened === token) return;
		opened = token;
		void device.open(token);
	});
	async function confirm() {
		await device.claim();
		if (!device.connected) return;
		// הקישור נוצל. לא משאירים אותו בכתובת ובהיסטוריה.
		token = '';
		replaceState(resolve('/pair'), {});
	}
	async function replace() {
		await device.disconnect();
		if (device.issue || device.connected) return;
		opened = token;
		await device.open(token);
	}
	const problem = $derived(
		device.issue === 'expired' || device.issue === 'revoked'
			? t.expired
			: device.issue === 'storage'
				? t.storage
				: device.issue
					? t.failed
					: ''
	);
</script>

<svelte:window onhashchange={read} />
<svelte:head>
	<title>{t.title}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	{#if device.connected}
		<h1>{token ? t.already : t.connected} <bdi>{device.nickname}</bdi></h1>
		{#if token}
			<p>{t.replaceWarning}</p>
			<button disabled={device.busy} onclick={replace}>{t.replace}</button>
		{:else}
			<p>{t.tracking}</p>
		{/if}
		<!-- המשחקים מוגשים מאפליקציות אחרות ואינם נתיבים של הפורטל. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<nav aria-label={t.games}>
			<a href="/games/find-letter/" data-sveltekit-reload>{t.letters}</a>
			<a href="/games/wordys/select" data-sveltekit-reload>{t.wordys}</a>
		</nav>
	{:else if device.offer}
		<h1>{t.ask} <bdi>{device.offer}</bdi>?</h1>
		{#if problem}<p role="alert">{problem}</p>{/if}
		<button disabled={device.busy} onclick={confirm}>{t.confirm}</button>
	{:else}
		<h1>{t.title}</h1>
		{#if problem}
			<p role="alert">{problem}</p>
			{#if token && device.issue === 'pair'}
				<button disabled={device.busy} onclick={() => device.open(token)}>{t.retry}</button>
			{/if}
		{:else if device.loaded && !token}
			<p role="alert">{t.missing}</p>
		{:else}
			<p role="status">{t.loading}</p>
		{/if}
	{/if}
</main>

<style>
	main {
		display: grid;
		gap: 1.25rem;
		max-inline-size: 34rem;
		margin-inline: auto;
		padding: clamp(2rem, 12vh, 7rem) 1.5rem 2rem;
		color: #233d36;
		font-family: 'Heebo', Arial, sans-serif;
		font-size: 1.125rem;
		text-align: center;
	}
	h1 {
		font-size: 2rem;
		font-weight: 500;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	nav {
		display: grid;
		gap: 0.75rem;
	}
	button,
	nav a {
		min-block-size: 3.5rem;
		display: grid;
		place-items: center;
		padding: 0.75rem 1.25rem;
		border: 1px solid #1f5c4a;
		border-radius: 0.875rem;
		background: #1f5c4a;
		color: white;
		font-weight: 500;
		cursor: pointer;
	}
	nav a {
		background: white;
		color: #1f5c4a;
	}
	button:disabled {
		opacity: 0.6;
	}
	:focus-visible {
		outline: 3px solid #1d4ed8;
		outline-offset: 3px;
	}
</style>

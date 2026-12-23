<script lang="ts">
	import type { Collection } from 'platform-client';
	import { device, assignedPath } from '$lib/services/device.svelte';
	import { deviceText as text, language } from '$lib/services/language';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import DeliveryStatus from '$lib/components/DeliveryStatus.svelte';

	const navigation = useNavigation();
	let failed = $state(false);

	async function play(collection: Collection) {
		if (!device.prepare(collection)) return;
		const result = await navigation.go(assignedPath);
		if (result.isErr()) {
			device.stopPractice();
			failed = true;
		}
	}
	// תקלות של תהליך הצימוד עצמו מוצגות לצוות בהגדרות בלבד.
	const issue = $derived(
		device.issue === 'pair' || device.issue === 'waiting' ? null : device.issue
	);
</script>

<section class="min-w-0 space-y-3 text-slate-800">
	{#if device.connected}
		<h1 class="wrap-anywhere pe-14 text-3xl font-bold">
			{text.title} <bdi>{device.nickname}</bdi>
		</h1>
	{/if}
	{#if issue}<p role="alert" class="pe-14 font-medium text-red-800">{text.error[issue]}</p>{/if}
	{#if failed}<p role="alert">{language.game.navigationFailed}</p>{/if}
	{#if device.connected}
		<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/80 p-4">
			<div class="space-y-1">
				<p role="status" data-download={device.download}>{text.download[device.download]}</p>
				{#if device.expiresAt === null}
					<p>{text.untilRevoked}</p>
				{:else if device.expiresAt}<p>
						{text.valid}
						{new Date(device.expiresAt).toLocaleString('he-IL')}
					</p>{/if}
				{#if device.collections?.length}<p data-offline-ready={device.shellReady}>
						{device.shellReady ? text.offline : text.shell}
					</p>{/if}
				<DeliveryStatus />
			</div>
			<button class="action" disabled={device.download === 'loading'} onclick={device.refresh}
				>{text.refresh}</button
			>
		</div>
		{#if device.collections?.length === 0}<p>{text.waiting}</p>{/if}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each device.collections ?? [] as collection (collection.id)}
				<button
					class="min-h-32 rounded-3xl border-b-8 border-orange-400 bg-white p-6 text-start shadow-sm hover:shadow-lg"
					onclick={() => play(collection)}
					data-assignment
				>
					<strong class="block wrap-anywhere text-2xl">{collection.data.title}</strong>
					<span
						>{collection.data.items.filter((item) => item.type === 'word').length}
						{text.words} · {text.version}
						{collection.data.revision}</span
					>
				</button>
			{/each}
		</div>
	{/if}
</section>

<style>
	.action {
		min-block-size: 44px;
		padding: 0.6rem 1rem;
		background: white;
		color: #9a3412;
		border: 1px solid #c2410c;
		border-radius: 0.875rem;
		font-weight: 600;
	}
	button:focus-visible {
		outline: 3px solid #1d4ed8;
		outline-offset: 3px;
	}
	button:disabled {
		opacity: 0.65;
	}
</style>

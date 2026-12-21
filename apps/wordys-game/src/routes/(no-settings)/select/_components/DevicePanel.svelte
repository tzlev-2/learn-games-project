<script lang="ts">
	import { AdminGate } from 'learn-booster-kit';
	import type { Collection } from 'platform-client';
	import { device, assignedPath } from '$lib/services/device.svelte';
	import { deviceText as text, language } from '$lib/services/language';
	import { useNavigation } from '$lib/navigation/navigation-context';
	import DeliveryStatus from '$lib/components/DeliveryStatus.svelte';

	const navigation = useNavigation();
	let admin = $state(false);
	let confirming = $state(false);
	let failed = $state(false);

	async function play(collection: Collection) {
		if (!device.prepare(collection)) return;
		const result = await navigation.go(assignedPath);
		if (result.isErr()) {
			device.stopPractice();
			failed = true;
		}
	}
	function close() {
		if (device.code) void device.disconnect();
		admin = confirming = false;
	}
</script>

<section class="min-w-0 space-y-3 text-slate-800" aria-label={text.manage}>
	<div class="flex flex-wrap items-center justify-between gap-2 pe-14">
		{#if device.connected}
			<h1 class="wrap-anywhere text-3xl font-bold">{text.title} <bdi>{device.nickname}</bdi></h1>
		{/if}
		{#if admin}
			<button class="action" onclick={close}>{text.close}</button>
		{:else}
			<AdminGate onUnlock={() => (admin = true)}>
				<button class="action" data-pairing-gate>{text.manage}</button>
			</AdminGate>
		{/if}
	</div>
	{#if device.issue}<p role="alert" class="font-medium text-red-800">
			{text.error[device.issue]}
		</p>{/if}
	{#if failed}<p role="alert">{language.game.navigationFailed}</p>{/if}
	{#if admin}
		<div class="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
			{#if device.connected}
				<label class="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
					<input
						type="checkbox"
						class="size-5"
						checked={device.tracking}
						disabled={device.busy}
						onchange={(e) => device.setTracking(e.currentTarget.checked)}
					/>
					{text.tracking}
				</label>
				<p>{text.notice}</p>
				{#if confirming}
					<p class="text-red-800">{text.disconnectWarning}</p>
					<button
						class="action"
						onclick={() => {
							confirming = false;
							void device.disconnect();
						}}>{text.confirm}</button
					>
					<button class="action" onclick={() => (confirming = false)}>{text.cancel}</button>
				{:else}
					<button class="action" onclick={() => (confirming = true)}>{text.disconnect}</button>
				{/if}
			{:else if device.code}
				<p>{text.instructions}</p>
				<strong class="block text-4xl tracking-widest" dir="ltr" data-pair-code
					>{device.code}</strong
				>
				{#if device.expiresAt}<p>
						{text.valid}
						{new Date(device.expiresAt).toLocaleTimeString('he-IL')}
					</p>{/if}
				<button class="action" disabled={device.busy} onclick={device.claim}>{text.claim}</button>
				<button class="action" onclick={close}>{text.cancel}</button>
			{:else}
				<button class="action" disabled={device.busy} onclick={device.pair}>{text.pair}</button>
			{/if}
		</div>
	{/if}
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

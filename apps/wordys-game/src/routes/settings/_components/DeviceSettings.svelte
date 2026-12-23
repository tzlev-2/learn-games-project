<script lang="ts">
	import { onDestroy } from 'svelte';
	import { device } from '$lib/services/device.svelte';
	import { deviceText as text } from '$lib/services/language';
	import DeliveryStatus from '$lib/components/DeliveryStatus.svelte';

	let confirming = $state(false);

	// קוד שלא הושלם אינו נשאר פתוח אחרי יציאה מההגדרות.
	onDestroy(() => {
		if (!device.connected && device.code) void device.disconnect();
	});
</script>

<section
	class="space-y-3 rounded-2xl border border-orange-200 bg-orange-50/50 p-4 text-slate-800"
	aria-labelledby="device-title"
	data-device-settings
>
	<h2 id="device-title" class="text-lg font-semibold">{text.manage}</h2>
	{#if device.issue}<p role="alert" class="font-medium text-red-800">
			{text.error[device.issue]}
		</p>{/if}
	{#if device.connected}
		<p class="font-semibold">{text.title} <bdi>{device.nickname}</bdi></p>
		{#if device.expiresAt === null}
			<p>{text.untilRevoked}</p>
		{:else if device.expiresAt}<p>
				{text.valid}
				{new Date(device.expiresAt).toLocaleString('he-IL')}
			</p>{/if}
		<p role="status" data-download={device.download}>{text.download[device.download]}</p>
		{#if device.collections?.length}<p data-offline-ready={device.offlineReady}>
				{device.offlineReady ? text.offline : device.shellReady ? text.media : text.shell}
			</p>{/if}
		<button class="action" disabled={device.download === 'loading'} onclick={device.refresh}
			>{text.refresh}</button
		>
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
		<DeliveryStatus />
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
		<strong class="block text-4xl tracking-widest" dir="ltr" data-pair-code>{device.code}</strong>
		{#if device.expiresAt}<p>
				{text.valid}
				{new Date(device.expiresAt).toLocaleTimeString('he-IL')}
			</p>{/if}
		<button class="action" disabled={device.busy} onclick={device.claim}>{text.claim}</button>
		<button class="action" onclick={() => device.disconnect()}>{text.cancel}</button>
	{:else}
		<button class="action" disabled={device.busy} onclick={device.pair}>{text.pair}</button>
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

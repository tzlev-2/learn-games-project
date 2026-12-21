<script lang="ts">
	import { device } from '$lib/services/device.svelte';
	import { deviceText as text } from '$lib/services/language';
</script>

<div role="status" data-delivery={device.delivery}>
	{#if device.issue === 'storage'}
		{text.error.storage}
	{:else if device.writing}
		{text.saving}
	{:else if !device.tracking}
		{text.trackingOff}
	{:else if device.delivery !== 'idle'}
		{text.delivery[device.delivery]}
	{:else if !device.pending}
		{text.sent}
	{/if}
	{#if device.pending > 0}
		<span>{text.pending} · {device.pending}</span>
	{/if}
</div>

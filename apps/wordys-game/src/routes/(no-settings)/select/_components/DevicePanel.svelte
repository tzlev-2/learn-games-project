<script lang="ts">
	import { device } from '$lib/services/device.svelte';
	import { createPracticeStart } from '$lib/services/practice-start.svelte';
	import { deviceText as text, language } from '$lib/services/language';

	const practice = createPracticeStart();
	// תקלות של תהליך הצימוד עצמו מוצגות לצוות בהגדרות בלבד.
	const issue = $derived(
		device.issue === 'pair' || device.issue === 'waiting' ? null : device.issue
	);
	const message = $derived(
		device.collections
			? !device.collections.length && text.empty
			: device.connected && text.download[device.download]
	);
</script>

<section class="min-w-0 space-y-3 text-slate-800">
	{#if device.connected}
		<h1 class="wrap-anywhere pe-14 text-3xl font-bold">
			{text.title} <bdi>{device.nickname}</bdi>
		</h1>
	{/if}
	{#if issue}<p role="alert" class="pe-14 font-medium text-red-800">{text.error[issue]}</p>{/if}
	{#if practice.failed}<p role="alert">{language.game.navigationFailed}</p>{/if}
	{#if message}<p role="status" class="py-8 text-center">{message}</p>{/if}
	{#if device.assigned.length}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each device.assigned as { id, data } (id)}
				<button
					class="min-h-32 rounded-3xl border-b-8 border-orange-400 bg-white p-6 text-start shadow-sm hover:shadow-lg disabled:opacity-65"
					disabled={!!practice.starting}
					onclick={() => practice.start(id)}
					data-assignment
				>
					<strong class="block wrap-anywhere text-2xl">{data.title}</strong>
					<span
						>{data.items.filter((item) => item.type === 'word').length}
						{text.words} · {text.version}
						{data.revision}</span
					>
				</button>
			{/each}
		</div>
	{/if}
</section>

<style>
	button:focus-visible {
		outline: 3px solid #1d4ed8;
		outline-offset: 3px;
	}
</style>

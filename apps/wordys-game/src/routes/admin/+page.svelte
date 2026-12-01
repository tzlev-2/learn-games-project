<script lang="ts">
	import { AdminGate } from 'learn-booster-kit';
	import { language } from '$lib/services/language';
	import ContentTransfer from './_components/ContentTransfer.svelte';

	let unlocked = $state(false);
</script>

<svelte:head><title>{language.contentTransfer.title}</title></svelte:head>

{#if unlocked}
	<ContentTransfer />
{:else}
	<section class="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
		<h2 class="text-xl font-semibold text-slate-800">{language.contentTransfer.title}</h2>
		<p class="my-4 text-slate-600">{language.contentTransfer.locked}</p>
		<AdminGate onUnlock={() => (unlocked = true)}>
			<button
				class="min-h-11 rounded-lg bg-orange-700 px-4 py-2 font-medium text-white hover:bg-orange-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
			>
				{language.contentTransfer.unlock}
			</button>
		</AdminGate>
	</section>
{/if}

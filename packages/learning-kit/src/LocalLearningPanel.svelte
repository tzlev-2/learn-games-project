<script lang="ts">
	import { onMount } from 'svelte';
	import LearningPanel from './LearningPanel.svelte';
	import type { localLearning } from './local';
	import { localText as t } from './language';
	let { learning }: { learning: ReturnType<typeof localLearning> } = $props();
	let ready = $state(false);
	let name = $state(''),
		active = $state(''),
		failed = $state(false);
	onMount(() => {
		active = learning.learner()?.name ?? '';
		ready = true;
	});
	function select(alias: string) {
		failed = !learning.choose(alias);
		if (!failed) {
			active = learning.learner()?.name ?? '';
			name = '';
		}
	}
</script>

{#if ready}<section dir="rtl">
		{#if active}
			{#key active}<LearningPanel tracker={learning.tracker} />{/key}
			<button type="button" onclick={() => select('')}>{t.leave}</button>
		{:else}
			<details>
				<summary>{t.title}</summary>
				<p>{t.hint}</p>
				<input
					aria-label={t.alias}
					placeholder={t.alias}
					maxlength="32"
					autocomplete="off"
					bind:value={name}
				/>
				<button type="button" disabled={!name.trim()} onclick={() => select(name)}>{t.choose}</button>
			</details>
		{/if}
		{#if failed}<p role="alert">{t.error}</p>{/if}
	</section>{/if}

<style>
	section {
		color: #153554;
		background: white;
		border-radius: 1rem;
		padding: 1rem;
		max-width: 100%;
		box-sizing: border-box;
	}
	summary {
		cursor: pointer;
		font-weight: 700;
	}
	p {
		margin: 0.65rem 0;
	}
	input,
	button {
		padding: 0.65rem;
		border-radius: 0.6rem;
		max-width: 100%;
		border: 1px solid #7591ac;
	}
	button {
		background: #154c82;
		color: white;
		margin: 0.5rem;
		cursor: pointer;
	}
	button:disabled {
		opacity: 0.5;
	}
</style>

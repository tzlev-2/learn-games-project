<script lang="ts">
	import type { Step } from 'learning-evaluators';
	let { step }: { step: Step } = $props();
</script>

<svg width="48" height="42" viewBox="0 0 64 56" fill="none" aria-hidden="true">
	{#if step === 'tomato'}
		<ellipse cx="32" cy="31" rx="26" ry="22" fill="#ce3927" />
		<ellipse cx="30" cy="28" rx="23" ry="19" fill="#fc5841" />
		<path d="M12 14l14-1 6-11 3 10 16-3-11 9 2 7-11-6-10 5 3-7Z" fill="#348643" />
		<path d="M13 30q0-5 4-7" stroke="#ffa993" stroke-width="4" stroke-linecap="round" />
	{:else if step === 'cucumber'}
		<g transform="rotate(-32 32 28)">
			<rect x="1" y="13" width="62" height="30" rx="15" fill="#297f49" />
			<path d="M12 23h37M12 32h37" stroke="#72b739" stroke-width="5" stroke-linecap="round" />
			<ellipse cx="51" cy="28" rx="10" ry="13" fill="#c8e979" />
			<path d="M51 21v14m-5-7h10" stroke="#faf8cd" stroke-width="3" />
		</g>
	{:else if step === 'wash'}
		<path d="M27 1Q8 25 8 34a19 19 0 0 0 38 0Q46 25 27 1" fill="#2697db" />
		<path d="M51 10Q43 21 43 25a8 8 0 0 0 16 0q0-4-8-15" fill="#68c6f7" />
		<path d="M16 33q0 10 10 12" stroke="#d3f4ff" stroke-width="4" stroke-linecap="round" />
	{:else if step === 'cut'}
		<rect x="5" y="19" width="54" height="32" rx="7" fill="#d69148" />
		<rect x="5" y="16" width="54" height="31" rx="7" fill="#f3bd76" />
		<path d="M9 10h32v11H20Q10 19 9 10" fill="#809aa3" />
		<rect x="39" y="8" width="21" height="8" rx="4" fill="#304e52" />
		{#each [17, 32, 47] as x}<circle
				cx={x}
				cy="33"
				r="7"
				fill="#a9d655"
				stroke="#35824a"
				stroke-width="3"
			/>{/each}
	{:else}
		{#if step === 'mix'}
			<path d="M33 35L51 6" stroke="#a8642a" stroke-width="6" stroke-linecap="round" />
			<path d="M28 6Q1 8 15 21l-1-8m1 8-9-1" stroke="#277567" stroke-width="4" stroke-linecap="round" />
		{:else}
			<path d="M32 3v16m-8-7 8 8 8-8" stroke="#277567" stroke-width="5" stroke-linecap="round" />
		{/if}
		<ellipse cx="32" cy="29" rx="28" ry="7" fill="#77d1ad" />
		<path d="M4 29Q7 53 32 53T60 29Q31 39 4 29" fill="#138378" />
		<path d="M12 38q18 8 40 0" stroke="#83dfcc" stroke-width="3" />
	{/if}
</svg>

<style>
	svg {
		display: block;
		margin: auto;
	}
</style>

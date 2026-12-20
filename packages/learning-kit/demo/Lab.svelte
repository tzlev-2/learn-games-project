<script lang="ts">
	import Demo from './Demo.svelte';
	import Salad from './Salad.svelte';
	import Simulation from './Simulation.svelte';
	import { lab } from './language';
	const tabs = ['salad', 'piano', 'navigation', 'gingim'] as const;
	let tab = $state<(typeof tabs)[number]>('salad');
</script>

<svelte:head><title>{lab.title}</title></svelte:head>
<div class="lab">
	<nav aria-label={lab.title}>
		{#each tabs as id}
			<button aria-pressed={tab === id} onclick={() => (tab = id)}>{lab[id]}</button>
		{/each}
	</nav>
	{#key tab}
		{#if tab === 'piano'}<Demo />
		{:else if tab === 'salad'}<Salad />
		{:else}<Simulation mode={tab} />{/if}
	{/key}
</div>

<style>
	.lab {
		font:
			1rem/1.5 system-ui,
			sans-serif;
		color: #173c35;
		max-width: 740px;
		margin: auto;
		padding: 1rem;
	}
	nav {
		display: flex;
		gap: 0.3rem;
		justify-content: center;
		flex-wrap: wrap;
	}
	button {
		font: inherit;
		font-weight: 650;
		cursor: pointer;
		border: none;
		border-radius: 20px;
		min-height: 44px;
		background: transparent;
		color: #365856;
		padding: 0 0.9rem;
	}
	button:hover {
		background: #e2ece9;
	}
	button[aria-pressed='true'] {
		background: #154f45;
		color: white;
	}
	.lab :global(button:focus-visible) {
		outline: 3px solid #e48123;
		outline-offset: 3px;
	}
	@media (max-width: 540px) {
		button {
			padding: 0 0.4rem;
			font-size: 0.86rem;
		}
		.lab {
			padding: 0.6rem;
		}
	}
</style>

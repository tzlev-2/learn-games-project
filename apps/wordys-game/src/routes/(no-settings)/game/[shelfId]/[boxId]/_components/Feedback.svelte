<script lang="ts">
	import { language } from '$lib/services/language';
	let { show } = $props<{ show: boolean }>();
</script>

{#if show}<div class="feedback" role="status">{language.game.wellDone}</div>{/if}

<style>
	.feedback {
		position: fixed;
		inset-block-start: 5rem;
		inset-inline: 1rem;
		inline-size: fit-content;
		max-inline-size: calc(100% - 2rem);
		margin-inline: auto;
		padding: 1rem 1.5rem;
		background: #16a34a;
		color: white;
		font-size: clamp(1.5rem, 5vw, 3rem);
		font-weight: 700;
		border-radius: 1.5rem;
		z-index: 30;
		pointer-events: none;
		text-align: center;
	}
</style>

<script lang="ts">
	let {
		src,
		alt,
		onclick,
		disabled = false
	} = $props<{ src: string; alt: string; onclick?: () => void; disabled?: boolean }>();
</script>

<button {onclick} {disabled} aria-label={alt}>
	<img {src} {alt} />
</button>

<style>
	button {
		display: block;
		inline-size: 100%;
		block-size: 100%;
		min-inline-size: 0;
		padding: 0.5rem;
		background: white;
		border: 4px solid white;
		border-radius: 1rem;
	}
	img {
		display: block;
		inline-size: 100%;
		block-size: 100%;
		object-fit: contain;
	}
	button:focus-visible {
		outline: 4px solid #2563eb;
	}
</style>

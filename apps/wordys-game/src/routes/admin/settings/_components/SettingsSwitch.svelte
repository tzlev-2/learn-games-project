<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	let {
		checked,
		onchange,
		'aria-label': ariaLabel
	}: Pick<HTMLInputAttributes, 'checked' | 'onchange' | 'aria-label'> = $props();
</script>

<input type="checkbox" class="settings-switch" {checked} {onchange} aria-label={ariaLabel} />

<style>
	input.settings-switch {
		appearance: none;
		direction: ltr;
		position: relative;
		inline-size: 44px;
		block-size: 24px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: #e2e8f0;
		flex-shrink: 0;
		cursor: pointer;
	}
	input.settings-switch::before {
		content: '';
		position: absolute;
		inset-block-start: 4px;
		inset-inline-start: 4px;
		inline-size: 16px;
		block-size: 16px;
		border-radius: 50%;
		background: white;
		box-shadow: 0 1px 2px #0000000d;
	}
	input.settings-switch:checked {
		background: #2563eb;
	}
	input.settings-switch:checked::before {
		inset-inline-start: 24px;
	}
	input.settings-switch:focus-visible {
		outline: 2px solid #2563eb;
		outline-offset: 3px;
	}
	input.settings-switch:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>

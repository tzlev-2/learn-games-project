<script lang="ts">
	import { keyboardKeys } from '$lib/game/input-model';
	import { language } from '$lib/services/language';
	import backspace from '$lib/assets/backspace.svg';
	interface Props {
		onKeyPress: (char: string) => void;
		onDelete: () => void;
		targetWord: string;
		mode: 'full' | 'focused';
		disabled: boolean;
	}
	let { onKeyPress, onDelete, targetWord, mode, disabled }: Props = $props();
	let keys = $derived(keyboardKeys(targetWord, mode));
</script>

<div class="keyboard" role="group" aria-label={language.game.keyboard} dir="rtl">
	<div class="keys">
		{#each keys as key (key)}
			<button class="key-char" {disabled} aria-label={key} onclick={() => onKeyPress(key)}
				>{key}</button
			>
		{/each}
	</div>
	<div class="actions">
		<button
			class="key-space"
			{disabled}
			onclick={() => onKeyPress(' ')}
			aria-label={language.game.space}>{language.game.space}</button
		>
		<button class="key-delete" {disabled} onclick={onDelete} aria-label={language.game.delete}
			><img src={backspace} alt="" /></button
		>
	</div>
</div>

<style>
	.keyboard {
		inline-size: 100%;
		padding: 0.75rem;
		background: #e2e8f0;
		border-block-start: 1px solid #cbd5e1;
	}
	.keys {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(70px, 1fr));
		gap: 8px;
		max-inline-size: 70rem;
		margin-inline: auto;
	}
	button {
		min-inline-size: 70px;
		min-block-size: 70px;
		border: 1px solid #cbd5e1;
		border-block-end-width: 4px;
		border-radius: 0.5rem;
		background: white;
		color: #1e293b;
		touch-action: manipulation;
	}
	.key-char {
		font-size: 2rem;
		font-weight: 600;
	}
	button:active:enabled {
		background: #f1f5f9;
		border-block-end-width: 1px;
	}
	button:disabled {
		opacity: 0.5;
	}
	.actions {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-block-start: 8px;
	}
	.key-space {
		inline-size: min(24rem, 65%);
		font-size: 1.25rem;
	}
	.key-delete {
		display: grid;
		place-items: center;
	}
	.key-delete img {
		inline-size: 2rem;
		block-size: 2rem;
	}
</style>

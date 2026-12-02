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
	const rows = language.game.keyboardRows.map((row) => Array.from(row));
	const baseKeys = rows.flat();
	let keys = $derived(keyboardKeys(targetWord, mode));
	let extraKeys = $derived(keys.filter((key) => !baseKeys.includes(key)));
	let extraRows = $derived(
		Array.from({ length: Math.ceil(extraKeys.length / 11) }, (_, index) =>
			extraKeys.slice(index * 11, (index + 1) * 11)
		)
	);
</script>

<div class="keyboard" role="group" aria-label={language.game.keyboard} dir="rtl">
	{#each rows as row, index (index)}
		<div class="keyboard-row">
			{#if index === 0}
				<div class="key-wrapper delete-wrapper">
					<button class="key-delete" {disabled} onclick={onDelete} aria-label={language.game.delete}
						><img src={backspace} alt="" /></button
					>
				</div>
			{/if}
			{#each row as key (key)}
				{@const visible = keys.includes(key)}
				<div class="key-wrapper">
					<button
						class="key-char"
						class:is-hidden={!visible}
						disabled={disabled || !visible}
						aria-hidden={!visible}
						aria-label={key}
						onclick={() => onKeyPress(key)}>{key}</button
					>
				</div>
			{/each}
		</div>
	{/each}
	<div class="keyboard-row">
		<div class="key-wrapper spacer" aria-hidden="true"></div>
		<div class="key-wrapper space-wrapper">
			<button
				class="key-space"
				{disabled}
				onclick={() => onKeyPress(' ')}
				aria-label={language.game.space}
			></button>
		</div>
		<div class="key-wrapper spacer" aria-hidden="true"></div>
	</div>
	{#each extraRows as row, index (index)}
		<div class="keyboard-row extra-keys">
			{#each row as key (key)}
				<div class="key-wrapper">
					<button class="key-char" {disabled} aria-label={key} onclick={() => onKeyPress(key)}
						>{key}</button
					>
				</div>
			{/each}
		</div>
	{/each}
</div>

<style>
	.keyboard {
		inline-size: 100%;
		block-size: 100%;
		min-block-size: 0;
		padding: clamp(6px, 1.1dvh, 12px) max(0.5rem, env(safe-area-inset-left))
			clamp(6px, 1.1dvh, 12px) max(0.5rem, env(safe-area-inset-right));
		display: flex;
		flex-direction: column;
		gap: clamp(4px, 0.9dvh, 8px);
		background: #e2e8f0;
		box-shadow: 0 -4px 6px -1px #0000001a;
		user-select: none;
	}
	.keyboard-row {
		flex: 1;
		min-block-size: 0;
		display: flex;
		justify-content: center;
		gap: clamp(2px, 0.44vw, 6px);
		inline-size: 100%;
	}
	.key-wrapper {
		position: relative;
		flex: 0 0 8%;
		max-inline-size: 80px;
		block-size: 100%;
		container-type: size;
	}
	.delete-wrapper {
		max-inline-size: none;
	}
	.space-wrapper {
		flex-basis: 40%;
		max-inline-size: 20rem;
	}
	button {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		inline-size: 100%;
		block-size: 100%;
		padding: 0;
		border: 1px solid #cbd5e1;
		border-block-end-width: 4px;
		border-block-end-color: #94a3b8;
		border-radius: 0.5rem;
		background: white;
		color: #1e293b;
		box-shadow: 0 1px 2px #0000000d;
		touch-action: manipulation;
	}
	.key-char {
		font-size: min(100cqw, 70cqh);
		font-weight: 500;
		line-height: 1;
	}
	button:hover:enabled {
		background: #f8fafc;
	}
	button:active:enabled {
		background: #f1f5f9;
		border-block-end-width: 1px;
		transform: translateY(3px);
	}
	button:focus-visible {
		outline: 3px solid #2563eb;
		outline-offset: 2px;
	}
	button:disabled:not(.is-hidden) {
		opacity: 0.5;
	}
	.is-hidden {
		background: #f8fafc;
		color: transparent;
		cursor: default;
	}
	.spacer {
		border: 1px solid #cbd5e1;
		border-block-end: 4px solid #94a3b8;
		border-radius: 0.5rem;
		background: white;
		box-shadow: 0 1px 2px #0000000d;
	}
	.key-delete {
		border-color: #94a3b8;
		border-block-end-color: #64748b;
		background: #e2e8f0;
	}
	.key-delete img {
		inline-size: min(70%, 1.5rem);
		block-size: min(70%, 1.5rem);
	}
</style>

<script lang="ts">
	import { language } from '$lib/services/language';
	interface Props {
		value: string;
		disabled: boolean;
		error: boolean;
		virtual: boolean;
		onEdit: (
			value: string,
			source: 'paste' | 'physical' | 'composition',
			letter?: string
		) => string;
	}
	let { value, disabled, error, virtual, onEdit }: Props = $props();
	let composing = $state(false);
	let compositionValue = $state('');
	function focusInput(element: HTMLInputElement) {
		if (!disabled) element.focus({ preventScroll: true });
	}
	function commit(
		element: HTMLInputElement,
		source: 'paste' | 'physical' | 'composition',
		letter?: string
	) {
		const accepted = onEdit(element.value, source, letter);
		// הדפדפן עלול לא לרנדר ערך שנדחה כי ה-prop נשאר זהה.
		element.value = accepted;
	}
</script>

<input
	{@attach focusInput}
	type="text"
	inputmode={virtual ? 'none' : 'text'}
	autocomplete="off"
	autocapitalize="off"
	spellcheck={false}
	value={composing ? compositionValue : value}
	{disabled}
	aria-label={language.game.inputLabel}
	aria-invalid={error}
	placeholder={language.game.typeWord}
	class={{ error }}
	dir="rtl"
	oncompositionstart={(event) => {
		composing = true;
		compositionValue = event.currentTarget.value;
	}}
	oncompositionend={(event) => {
		composing = false;
		commit(event.currentTarget, 'composition', event.data);
	}}
	oninput={(event) => {
		if (composing || (event instanceof InputEvent && event.isComposing)) {
			compositionValue = event.currentTarget.value;
			return;
		}
		commit(
			event.currentTarget,
			event instanceof InputEvent && event.inputType === 'insertFromPaste' ? 'paste' : 'physical',
			event instanceof InputEvent ? (event.data ?? undefined) : undefined
		);
	}}
/>

<style>
	input {
		box-sizing: border-box;
		inline-size: 100%;
		min-inline-size: 0;
		block-size: var(--input-size, 56px);
		min-block-size: 0;
		text-align: center;
		font-size: clamp(1rem, 3.5dvh, 1.75rem);
		padding: 0.25rem 0.75rem;
		border: 3px solid #60a5fa;
		border-radius: 0.75rem;
		background: white;
	}
	input:focus {
		outline: 3px solid #2563eb;
		outline-offset: 2px;
	}
	input:disabled {
		opacity: 0.75;
	}
	input.error {
		border-color: #ef4444;
		background: #fef2f2;
		animation: shake 0.2s ease-in-out;
	}
	@keyframes shake {
		25% {
			transform: translateX(-4px);
		}
		75% {
			transform: translateX(4px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		input.error {
			animation: none;
		}
	}
</style>

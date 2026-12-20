import { mount, unmount } from 'svelte';
import { expect, it } from 'vitest';
import TypingInput from './TypingInput.svelte';

it('distinguishes device input, paste and committed composition', async () => {
	const target = document.createElement('div');
	const edits: string[] = [];
	const component = mount(TypingInput, {
		target,
		props: {
			value: '',
			disabled: false,
			error: false,
			virtual: false,
			onEdit(value, source) {
				edits.push(source);
				return value;
			}
		}
	});
	try {
		const input = target.querySelector('input')!;
		input.value = 'מ';
		input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
		input.value = 'מי';
		input.dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
		input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		input.value = 'מים';
		input.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
		input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'ם' }));
		expect(edits).toEqual(['physical', 'paste', 'composition']);
	} finally {
		await unmount(component);
	}
});

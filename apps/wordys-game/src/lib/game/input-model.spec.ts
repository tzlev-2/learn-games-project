import { describe, it, expect } from 'vitest';
import {
	correctPrefixLength,
	evaluateInput,
	keyboardKeys,
	removeLastInputCharacter,
	replaceInputRange
} from './input-model';
describe('shared input policy A03', () => {
	it('handles paste, replacement and deletion as a single proposed edit', () => {
		const policy = { beginnerMode: true, errorFeedback: true };
		expect(evaluateInput('', 'בית-', 'בית-ספר 2', policy).value).toBe('בית-');
		expect(evaluateInput('בית-', 'בית-X', 'בית-ספר 2', policy).value).toBe('בית-');
		expect(evaluateInput('בית-', 'בי', 'בית-ספר 2', policy).error).toBe(false);
		expect(replaceInputRange('בית-ספר', 4, 7, 'אב')).toBe('בית-אב');
	});
	it('disables all error feedback while still rejecting incorrect beginner input', () => {
		const normal = evaluateInput('ב', 'בז', 'בית', { beginnerMode: false, errorFeedback: false });
		const beginner = evaluateInput('ב', 'בז', 'בית', { beginnerMode: true, errorFeedback: false });
		expect(normal.error).toBe(false);
		expect(normal.feedback).toBe('none');
		expect(beginner.value).toBe('ב');
		expect(beginner.error).toBe(false);
		expect(beginner.feedback).toBe('none');
	});
	it('includes every target symbol in both keyboard modes while keeping the full alphabet', () => {
		const target = '🧩בית-ספר 23';
		for (const mode of ['full', 'focused'] as const)
			for (const char of Array.from(target).filter((char) => char !== ' '))
				expect(keyboardKeys(target, mode)).toContain(char);
		expect(keyboardKeys(target, 'full')).toContain('ז');
		expect(keyboardKeys(target, 'focused')).not.toContain('ז');
	});
	it('counts and deletes a non-BMP symbol as one character before a letter', () => {
		const target = '🧩א-2';
		const policy = { beginnerMode: true, errorFeedback: true };
		expect(correctPrefixLength('🧩', target)).toBe(1);
		expect(correctPrefixLength('🧩א', target)).toBe(2);
		expect(correctPrefixLength(target, target)).toBe(4);
		// שני הסימנים מתחילים באותה יחידת UTF-16, אך אינם אותו תו.
		expect(correctPrefixLength('🥕', target)).toBe(0);
		expect(evaluateInput('', '\ud83e', target, policy).value).toBe('');
		expect(evaluateInput('', '🧩', target, policy).correctPrefix).toBe(1);
		expect(removeLastInputCharacter('🧩א')).toBe('🧩');
		expect(removeLastInputCharacter('🧩')).toBe('');
		expect(removeLastInputCharacter('')).toBe('');
		expect(evaluateInput('🧩', removeLastInputCharacter('🧩'), target, policy).error).toBe(false);
		expect(evaluateInput('🧩א-', target, target, policy).complete).toBe(true);
	});
	it('keeps DOM selection offsets in UTF-16 when replacing a full non-BMP symbol', () => {
		expect(replaceInputRange('🧩א', 0, 2, '🐈')).toBe('🐈א');
		expect(replaceInputRange('🧩א', 2, 3, 'ב')).toBe('🧩ב');
	});
});

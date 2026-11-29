import { describe, it, expect, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import IconButton from 'learn-booster-kit/ui/primitives/IconButton.svelte';

const makeSnippet = (text: string) =>
	createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('IconButton', () => {
  it('native disabled blocks programmatic clicks and focus', () => {
    const onclick = vi.fn();
    const view = render(IconButton, { label: 'Native disabled', onclick, disabled: true });
    const button = view.container.querySelector('button')!;
    expect(button.disabled).toBe(true);
    button.click(); button.focus();
    expect(document.activeElement).not.toBe(button);
    expect(onclick).not.toHaveBeenCalled();
  });

	it('חייב label לנגישות', async () => {
		render(IconButton, {
			icon: makeSnippet('🔊'),
			label: 'השמע שוב',
			onclick: () => {}
		});
		await expect
			.element(page.getByRole('button'))
			.toHaveAttribute('aria-label', 'השמע שוב');
	});

	it('לא מציג טקסט ה-label כברירת מחדל', async () => {
		render(IconButton, { icon: makeSnippet('🔊'), label: 'HIDDEN', onclick: () => {} });
		// label לא מופיע כ-text content כשאין showLabel
		const btn = page.getByRole('button').element() as HTMLElement;
		const visibleText = btn.querySelector('[data-label-text]');
		expect(visibleText).toBeNull();
	});

	it('מציג טקסט כש-showLabel=true', async () => {
		render(IconButton, {
			icon: makeSnippet('🔊'),
			label: 'השמע שוב',
			showLabel: true,
			onclick: () => {}
		});
		await expect.element(page.getByRole('button')).toHaveTextContent('השמע שוב');
	});

	it('variant="floating" — מראה קבוע שלא תלוי ב-theme', async () => {
		render(IconButton, { icon: makeSnippet('⚙'), label: 'הגדרות', variant: 'floating' });
		const btn = page.getByRole('button');
		await expect.element(btn).toHaveAttribute('data-variant', 'floating');
		await expect.element(btn).toHaveClass(/bg-white\/80/);
		await expect.element(btn).toHaveClass(/text-slate-600/);
		await expect.element(btn).not.toHaveClass(/bg-surface-sunken/);
	});

	it('קורא ל-onclick בלחיצה', async () => {
		const onclick = vi.fn();
		render(IconButton, { icon: makeSnippet('🔊'), label: 'X', onclick });
		await page.getByRole('button').click();
		expect(onclick).toHaveBeenCalledOnce();
	});
});

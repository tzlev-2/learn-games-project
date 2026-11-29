import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import AdminGate from 'learn-booster-kit/ui/AdminGate.svelte';
const button = createRawSnippet(() => ({ render: () => '<button type="button">Gate</button>' }));
const span = createRawSnippet(() => ({ render: () => '<span>Gate</span>' }));

describe('AdminGate native activation', () => {
  for (const key of ['{Enter}', ' ']) {
    it(`has one focus owner and unlocks once from ${key}`, async () => {
      const onUnlock = vi.fn();
      const view = render(AdminGate, { children: button, onUnlock });
      expect(view.container.querySelectorAll('button,[tabindex="0"]')).toHaveLength(1);
      const target = page.getByRole('button', { name: 'Gate' }).element() as HTMLButtonElement;
      target.focus(); await userEvent.keyboard(key);
      await new Promise(resolve => setTimeout(resolve, 1000));
      await userEvent.keyboard(key); await userEvent.keyboard(key);
      expect(onUnlock).toHaveBeenCalledOnce();
    });
  }
  it('cleans every timer when destroyed during error feedback', () => {
    vi.useFakeTimers();
    const onUnlock = vi.fn();
    const view = render(AdminGate, { children: button, onUnlock });
    const target = view.container.querySelector('button')!;
    target.click(); target.click();
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000); expect(onUnlock).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
  it('provides one explicit fallback activation owner', async () => {
    const onUnlock = vi.fn();
    const view = render(AdminGate, { mode: 'fallback', children: span, onUnlock });
    expect(view.container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    (view.container.querySelector('[role="button"]') as HTMLElement).focus();
    await userEvent.keyboard(' ');
    await new Promise(resolve => setTimeout(resolve, 1000));
    await userEvent.keyboard(' '); await userEvent.keyboard(' ');
    expect(onUnlock).toHaveBeenCalledOnce();
  });
});

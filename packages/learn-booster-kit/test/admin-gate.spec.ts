// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import AdminGate from '../src/ui/AdminGate.svelte';
import { language } from '../src/lib/language';

// jsdom אינו מממש Web Animations; מחוות הפתיחה וה-DOM נשארים אמיתיים.
vi.mock("svelte/transition", () => ({ fade: () => ({ duration: 0 }) }));

let instance: ReturnType<typeof mount> | undefined;
const children = createRawSnippet(() => ({
  render: () => '<button type="button">Settings</button>',
}));

function renderGate(tooltipAlign?: 'start' | 'end') {
  const onUnlock = vi.fn();
  instance = mount(AdminGate, {
    target: document.body,
    props: { children, onUnlock, ...(tooltipAlign ? { tooltipAlign } : {}) },
  });
  flushSync();
  return { button: document.querySelector('button')!, onUnlock };
}

function click(button: HTMLButtonElement) {
  button.click();
  flushSync();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-03T19:00:00Z'));
  document.documentElement.dir = 'rtl';
});

afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('dir');
  vi.useRealTimers();
});

describe('AdminGate tooltip alignment and gesture', () => {
  it.each([
    [undefined, 'start-0', 'start-4', 'end-0', 'end-4'],
    ['end', 'end-0', 'end-4', 'start-0', 'start-4'],
  ] as const)('aligns the tooltip and arrow for %s without changing the trigger',
    (align, edge, arrowEdge, otherEdge, otherArrowEdge) => {
      const { button, onUnlock } = renderGate(align);
      click(button);
      const paragraph = [...document.querySelectorAll('p')].find(
        (p) => p.textContent === language.gateInstructions,
      )!;
      const tooltip = paragraph.parentElement!;
      const arrow = tooltip.querySelector('div')!;
      expect(tooltip.classList.contains(edge)).toBe(true);
      expect(tooltip.classList.contains(otherEdge)).toBe(false);
      expect(arrow.classList.contains(arrowEdge)).toBe(true);
      expect(arrow.classList.contains(otherArrowEdge)).toBe(false);
      expect(document.querySelector('button')).toBe(button);
      expect(onUnlock).not.toHaveBeenCalled();
    },
  );

  it.each(['start', 'end'] as const)('keeps the delayed three-click gesture for %s', (align) => {
    const { button, onUnlock } = renderGate(align);
    click(button);
    vi.advanceTimersByTime(1100);
    click(button);
    expect(onUnlock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(160);
    click(button);
    expect(onUnlock).toHaveBeenCalledOnce();
  });

  it.each(['start', 'end'] as const)('rejects rapid clicks for %s', (align) => {
    const { button, onUnlock } = renderGate(align);
    click(button);
    vi.advanceTimersByTime(100);
    click(button);
    vi.advanceTimersByTime(100);
    click(button);
    expect(onUnlock).not.toHaveBeenCalled();
  });
});

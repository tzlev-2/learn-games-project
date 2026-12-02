// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import OverlayTimerPage from '../src/ui/OverlayTimerPage.svelte';

const mocks = vi.hoisted(() => ({
  fullyAvailable: true,
  timer: {
    isActive: true,
    progress: 50,
    color: '#22c55e',
    remainingSeconds: 40,
    start: vi.fn(),
    destroy: vi.fn(),
  },
}));

vi.mock('../src/lib/fully-kiosk/fully-kiosk', () => ({
  isFullyKiosk: () => mocks.fullyAvailable,
}));
vi.mock('../src/lib/overlay/overlay-timer-state.svelte', () => ({
  createOverlayTimerState: () => mocks.timer,
}));

let instance: ReturnType<typeof mount> | undefined;
let screenHeight: number;
let orientation: EventTarget;
const readScreenHeight = vi.fn(() => screenHeight);
const settings = { enabled: true, xPercent: 12, yPercent: 75, sizePx: 140 };

function renderPage(onUnavailable = vi.fn()) {
  instance = mount(OverlayTimerPage, {
    target: document.body,
    props: { onUnavailable },
  });
  flushSync();
  return document.querySelector<HTMLElement>('.overlay-root');
}

beforeEach(() => {
  mocks.fullyAvailable = true;
  mocks.timer.start.mockClear();
  mocks.timer.destroy.mockClear();
  readScreenHeight.mockClear();
  screenHeight = 800;
  orientation = new EventTarget();
  vi.spyOn(window.screen, 'height', 'get').mockImplementation(readScreenHeight);
  vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(1);
  Object.defineProperty(window.screen, 'orientation', {
    configurable: true,
    value: orientation,
  });
  localStorage.clear();
  localStorage.setItem('overlay-timer-settings', JSON.stringify(settings));
});

afterEach(async () => {
  if (instance) await unmount(instance);
  instance = undefined;
  document.body.innerHTML = '';
  Reflect.deleteProperty(window.screen, 'orientation');
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('OverlayTimerPage screen height', () => {
  it('uses the screen height in a one-pixel window and preserves timer placement', () => {
    const root = renderPage()!;
    const timer = root.querySelector<HTMLElement>('.timer-container')!;

    expect(window.innerHeight).toBe(1);
    expect(root.style.getPropertyValue('--overlay-height')).toBe('800px');
    expect(timer.style.left).toBe('12%');
    expect(timer.style.top).toBe('75%');
    expect(timer.style.width).toBe('140px');
    expect(timer.style.height).toBe('140px');
    expect(root.classList.contains('visible')).toBe(true);
    expect(root.querySelector('.countdown')?.textContent?.trim()).toBe('40');
    expect(mocks.timer.start).toHaveBeenCalledOnce();
    expect(localStorage.getItem('overlay-timer-settings')).toBe(JSON.stringify(settings));
  });

  it.each(['resize', 'orientationchange', 'screen-orientation-change'])(
    'updates from the screen after %s while the window remains one pixel high',
    (event) => {
      const root = renderPage()!;
      screenHeight = 1280;
      if (event === 'screen-orientation-change') {
        orientation.dispatchEvent(new Event('change'));
      } else {
        window.dispatchEvent(new Event(event));
      }
      flushSync();

      expect(window.innerHeight).toBe(1);
      expect(root.style.getPropertyValue('--overlay-height')).toBe('1280px');
      expect(root.querySelector<HTMLElement>('.timer-container')!.style.top).toBe('75%');
      expect(mocks.timer.start).toHaveBeenCalledOnce();
    },
  );

  it('supports rotation when the Screen Orientation API is unavailable', () => {
    Reflect.deleteProperty(window.screen, 'orientation');
    const root = renderPage()!;
    screenHeight = 1280;
    window.dispatchEvent(new Event('orientationchange'));
    flushSync();

    expect(root.style.getPropertyValue('--overlay-height')).toBe('1280px');
  });

  it('removes all screen listeners when the component is unmounted', async () => {
    renderPage();
    await unmount(instance!);
    instance = undefined;
    readScreenHeight.mockClear();

    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('orientationchange'));
    orientation.dispatchEvent(new Event('change'));
    flushSync();

    expect(readScreenHeight).not.toHaveBeenCalled();
    expect(mocks.timer.destroy).toHaveBeenCalledOnce();
    expect(document.querySelector('.overlay-root')).toBeNull();
  });

  it('keeps the unavailable flow without reading screen dimensions outside Fully', () => {
    mocks.fullyAvailable = false;
    const onUnavailable = vi.fn();

    expect(renderPage(onUnavailable)).toBeNull();
    expect(onUnavailable).toHaveBeenCalledOnce();
    expect(mocks.timer.start).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('orientationchange'));
    orientation.dispatchEvent(new Event('change'));
    expect(readScreenHeight).not.toHaveBeenCalled();
  });
});

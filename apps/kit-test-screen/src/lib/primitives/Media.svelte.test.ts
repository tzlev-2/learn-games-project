import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import BoosterContainer from 'learn-booster-kit/ui/BoosterContainer.svelte';
import VideoMain from 'learn-booster-kit/ui/VideoMain.svelte';
import SiteBoosterMain from 'learn-booster-kit/ui/SiteBoosterMain.svelte';
import { boosterService, getDefaultBoosterConfig, updateConfigResult, type Config, type MediaOutcome } from 'learn-booster-kit';
import { configStore } from '../../../../../packages/learn-booster-kit/src/lib/config/config-manager';
import { language } from '../../../../../packages/learn-booster-kit/src/lib/language';
import { createTimer } from '../../../../../packages/learn-booster-kit/src/lib/utils/timer';
import clipUrl from '../fixtures/reward.webm?url';
import invalidClipUrl from '../fixtures/invalid-video.txt?url';

const videoConfig = (suffix = ''): Config => {
  const config = getDefaultBoosterConfig();
  config.video = { source: 'local', videos: [{ url: clipUrl + suffix, mimeType: 'video/webm' }], hideProgressBar: false };
  config.rewardDisplayDurationMs = 1000;
  return config;
};
afterEach(() => vi.restoreAllMocks());

describe('built in media lifecycle and service integration', () => {
  it('reacts to source and hide-progress changes while prop override wins over global', async () => {
    const timer = createTimer();
    const a = videoConfig('?a');
    const view = render(VideoMain, { config: a, timer });
    await expect.poll(() => view.container.querySelector('source')?.getAttribute('src')).toBe(clipUrl + '?a');
    const b = videoConfig('?b'); b.video.hideProgressBar = true;
    await view.rerender({ config: b, timer });
    await expect.poll(() => view.container.querySelector('source')?.getAttribute('src')).toBe(clipUrl + '?b');
    expect(view.container.querySelector('video')?.classList.contains('hide-progress')).toBe(true);
    configStore.set(videoConfig('?global'));
    await tick();
    expect(view.container.querySelector('source')?.getAttribute('src')).toBe(clipUrl + '?b');
    view.unmount(); timer.stop();
  });
  it('ignores old video events after a new request uses the same media URL', async () => {
    const timer = createTimer(); timer.configure(10_000);
    const config = videoConfig();
    const view = render(VideoMain, { config, requestId: 'video-a', timer });
    const controls = view.component.modalController;
    const outcomes: MediaOutcome[] = [];
    const unsubscribe = controls.subscribeOutcome!(outcome => outcomes.push(outcome));
    const start = vi.spyOn(timer, 'start');
    const pause = vi.spyOn(timer, 'pause');
    const button = document.createElement('button'); button.textContent = 'Start owned video';
    button.onclick = controls.show; document.body.append(button);
    try {
      await expect.poll(() => view.container.querySelector('source')?.getAttribute('src')).toBe(clipUrl);
      await page.getByRole('button', { name: 'Start owned video' }).click();
      await expect.poll(() => outcomes.some(outcome => outcome.status === 'playing')).toBe(true);
      const oldVideo = view.container.querySelector('video')!;
      await view.rerender({ config, requestId: 'video-b', timer });
      outcomes.length = 0; start.mockClear(); pause.mockClear();
      oldVideo.dispatchEvent(new Event('playing'));
      oldVideo.dispatchEvent(new Event('waiting'));
      oldVideo.dispatchEvent(new Event('error'));
      oldVideo.dispatchEvent(new Event('ended'));
      expect(outcomes).toEqual([]);
      expect(start).not.toHaveBeenCalled();
      expect(pause).not.toHaveBeenCalled();
      expect(view.container.querySelector('video')).not.toBe(oldVideo);
      const activeVideo = view.container.querySelector('video')!;
      controls.hide(); outcomes.length = 0; start.mockClear(); pause.mockClear();
      activeVideo.dispatchEvent(new Event('playing'));
      activeVideo.dispatchEvent(new Event('waiting'));
      activeVideo.dispatchEvent(new Event('ended'));
      expect(outcomes).toEqual([]);
      expect(start).not.toHaveBeenCalled();
      expect(pause).not.toHaveBeenCalled();
    } finally {
      controls.hide(); unsubscribe(); button.remove(); view.unmount(); timer.stop();
    }
  });
  it('renders the requested video override over global site and returns real media completion', async () => {
    await boosterService.init();
    const global = { ...getDefaultBoosterConfig(), rewardType: 'site' as const, booster: { siteUrl: location.origin + '/site' } };
    expect((await updateConfigResult(global)).isOk()).toBe(true);
    const view = render(BoosterContainer);
    await tick();
    let pending: ReturnType<typeof boosterService.triggerRewardResult> | undefined;
    const start = document.createElement('button'); start.textContent = 'Play reward';
    start.onclick = () => { pending = boosterService.triggerRewardResult(undefined, videoConfig()); };
    document.body.append(start);
    await page.getByRole('button', { name: 'Play reward' }).click();
    const result = await pending!;
    start.remove();
    expect(result.isOk(), result.isErr() ? JSON.stringify(result.error) : "").toBe(true);
    expect(get(configStore).rewardType).toBe('site');
    expect(get(boosterService.rewardRequest)).toBeNull();
    expect(get(boosterService.isRewardActive)).toBe(false);
    view.unmount();
  });
  it('propagates a real invalid video decode error through the built in controls to Result', async () => {
    await boosterService.init();
    const view = render(BoosterContainer); await tick();
    const bad = videoConfig(); bad.video.videos = [{ url: 'data:video/webm;base64,aW52YWxpZA==', mimeType: 'video/webm' }];
    // כתובת HTTP עם גוף HTML יוצרת שגיאת decode של הנגן עצמו, בלי mock ל-controls.
    bad.video.videos[0].url = invalidClipUrl;
    const result = await boosterService.triggerRewardResult(undefined, bad);
    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().kind).toBe('media');
    expect(get(boosterService.isRewardActive)).toBe(false);
    view.unmount();
  });
  it('renders a site override over global video and handles the iframe lifecycle', async () => {
    await boosterService.init();
    expect((await updateConfigResult(videoConfig())).isOk()).toBe(true);
    const siteUrl = URL.createObjectURL(new Blob(['<!doctype html><html><body>Reward fixture</body></html>'], { type: 'text/html' }));
    const view = render(BoosterContainer); await tick();
    const override = { ...videoConfig(), rewardType: 'site' as const, booster: { siteUrl } };
    const result = await boosterService.triggerRewardResult(undefined, override);
    expect(result.isOk(), result.isErr() ? JSON.stringify(result.error) : '').toBe(true);
    expect(get(configStore).rewardType).toBe('video');
    view.unmount(); URL.revokeObjectURL(siteUrl);
  });
  it.each(['duration-ended', 'closed'] as const)('loads each requested site once after %s and never reloads a hidden source', async (reason) => {
    await boosterService.init();
    const root = `${location.origin}/__qa_site/${crypto.randomUUID()}`;
    const visits = async () => (await fetch(`${root}/requests`)).json();
    const siteConfig = (site: string): Config => ({
      ...videoConfig(), rewardType: 'site', booster: { siteUrl: `${root}/${site}` },
      system: { ...videoConfig().system, enableHideModalButton: true },
    });
    expect((await updateConfigResult(siteConfig('global'))).isOk()).toBe(true);
    const view = render(BoosterContainer); await tick();
    try {
      expect(await visits()).toEqual([]);
      const first = boosterService.triggerRewardResult(undefined, siteConfig('a'));
      await expect.poll(visits).toEqual(['a']);
      if (reason === 'closed') await page.getByRole('button', { name: language.closeReward }).click();
      expect((await first)._unsafeUnwrap().reason).toBe(reason);
      await tick();
      await new Promise(resolve => setTimeout(resolve, 200));
      expect(await visits()).toEqual(['a']);
      expect(view.container.querySelector('iframe')).toBeNull();

      // השהיה חושפת טעינה של A תחת מזהה חדש לפני setUrl(B).
      const second = boosterService.triggerRewardResult({ delay: 250 }, siteConfig('b'));
      await tick();
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(await visits()).toEqual(['a']);
      expect(view.container.querySelector('iframe')).toBeNull();
      await expect.poll(visits).toEqual(['a', 'b']);
      expect((await second)._unsafeUnwrap().reason).toBe('duration-ended');
      await tick();
      await new Promise(resolve => setTimeout(resolve, 200));
      expect(await visits()).toEqual(['a', 'b']);
      expect(view.container.querySelector('iframe')).toBeNull();
      expect(get(configStore).booster.siteUrl).toBe(`${root}/global`);
      expect(get(boosterService.rewardRequest)).toBeNull();
    } finally {
      view.unmount();
      await fetch(`${root}/requests`, { method: 'DELETE' });
    }
  });
  it('keeps iframe outcomes owned by their source when the request prop changes', async () => {
    const root = `${location.origin}/__qa_site/${crypto.randomUUID()}`;
    const timer = createTimer(); timer.configure(10_000);
    const view = render(SiteBoosterMain, { config: videoConfig(), requestId: 'site-a', timer });
    const controls = view.component.boosterController;
    const outcomes: MediaOutcome[] = [];
    const unsubscribe = controls.subscribeOutcome!(outcome => outcomes.push(outcome));
    const start = vi.spyOn(timer, 'start');
    try {
      controls.setUrl(`${root}/a`); controls.show();
      await expect.poll(() => outcomes).toEqual([{ requestId: 'site-a', status: 'playing' }]);
      const oldFrame = view.container.querySelector('iframe')!;
      await view.rerender({ config: videoConfig(), requestId: 'site-b', timer });
      outcomes.length = 0; start.mockClear();
      oldFrame.dispatchEvent(new Event('load'));
      await tick();
      expect(outcomes).toEqual([]);
      expect(start).not.toHaveBeenCalled();
      controls.setUrl(`${root}/b`);
      await expect.poll(() => outcomes).toEqual([{ requestId: 'site-b', status: 'playing' }]);
      start.mockClear();
      oldFrame.dispatchEvent(new Event('load'));
      await tick();
      expect(outcomes).toEqual([{ requestId: 'site-b', status: 'playing' }]);
      expect(start).not.toHaveBeenCalled();
      expect(await (await fetch(`${root}/requests`)).json()).toEqual(['a', 'b']);
    } finally {
      controls.hide(); unsubscribe(); view.unmount(); timer.stop();
      await fetch(`${root}/requests`, { method: 'DELETE' });
    }
  });
  it('exposes empty source status without an endless loading state', async () => {
    const config = videoConfig(); config.video = { source: 'google-drive', videos: [], googleDriveFolderUrl: '' };
    const timer = createTimer(); const view = render(VideoMain, { config, timer });
    await expect.poll(() => view.container.querySelector('[role="status"]')?.textContent).toContain(language.videoEmpty);
    view.unmount(); timer.stop();
  });
  it('releases only owned blob URLs when A resolves after B and on destroy', async () => {
    const validBytes = await (await fetch(clipUrl)).arrayBuffer();
    const originalFully = window.fully;
    window.fully = {} as NonNullable<Window['fully']>;
    const requests = new Map<string, (response: Response) => void>();
    vi.spyOn(globalThis, 'fetch').mockImplementation(input => new Promise(resolve => requests.set(String(input), resolve)));
    const revoked: string[] = [];
    const ownedUrls: string[] = [];
    const createUrl = URL.createObjectURL.bind(URL);
    const revokeUrl = URL.revokeObjectURL.bind(URL);
    vi.spyOn(URL, 'createObjectURL').mockImplementation(blob => { const url = createUrl(blob); ownedUrls.push(url); return url; });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(url => { revoked.push(url); revokeUrl(url); });
    const timer = createTimer();
    const a = videoConfig(); a.video.videos[0].url = 'https://localhost/a.mp4';
    const view = render(VideoMain, { config: a, timer }); await tick();
    const b = videoConfig(); b.video.videos[0].url = 'https://localhost/b.mp4';
    await view.rerender({ config: b, timer }); await tick();
    requests.get('https://localhost/b.mp4')!(new Response(new Blob([validBytes], { type: 'video/webm' })));
    await expect.poll(() => view.container.querySelector('source')?.getAttribute('src')).toMatch(/^blob:/);
    requests.get('https://localhost/a.mp4')!(new Response(new Blob([validBytes], { type: 'video/webm' })));
    await tick();
    expect(view.container.querySelector('source')?.getAttribute('src')).toBe(ownedUrls[0]);
    expect(revoked).not.toContain(ownedUrls[0]);
    view.unmount();
    expect(revoked.filter(url => url === ownedUrls[0])).toHaveLength(1);
    window.fully = originalFully;
  });
});

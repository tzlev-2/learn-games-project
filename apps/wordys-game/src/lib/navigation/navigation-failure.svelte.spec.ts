import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import {
	createSessionController,
	type SessionController
} from '$lib/game/session-controller.svelte';
import { DEFAULT_SETTINGS } from '$lib/stores/settings-schema';
import { language } from '$lib/services/language';
import { createSessionNavigation, type SessionNavigation } from './session-navigation';
import NavigationHarness from './__tests__/NavigationHarness.svelte';

const route = vi.hoisted(() => ({ href: '' }));
vi.mock('$app/state', () => ({
	page: {
		get url() {
			return new URL(route.href);
		},
		params: { shelfId: 'qa-session', boxId: 'qa-box' }
	}
}));
vi.mock('$app/navigation', async () => {
	const { onMount } = await import('svelte');
	return { afterNavigate: (callback: () => void) => onMount(callback) };
});
vi.mock('$lib/stores/shelves.svelte', () => ({
	shelvesStore: {
		revision: 1,
		shelves: [{ id: 'qa-session', boxes: [{ id: 'qa-box', cards: [{ id: 'card', word: 'בית' }] }] }]
	}
}));
vi.mock('$lib/services/assets', () => ({
	getAssetUrl: (path: string) => '/navigation-fixture/' + path,
	ensureCardImages: async () => [],
	isCardImageReady: () => true,
	getCardImageUrl: () => '',
	getCardAudioUrl: () => null,
	getLetterAudioUrl: () => null,
	praiseAudioUrl: '/navigation-fixture/well-done.wav',
	preloadSessionAudio: () => [],
	getCardImageState: () => ({
		status: 'ready',
		source: 'cdn',
		revision: 1,
		url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"/>'
	})
}));

const target = '/game/qa-session/qa-box?cards=card';
let session: SessionController;
let navigation: SessionNavigation;
let cleanup = () => {};
let targets: string[];
beforeEach(async () => {
	route.href = 'http://localhost' + target;
	targets = [];
	session = createSessionController(() => ({
		...DEFAULT_SETTINGS,
		cardRepetitions: 2,
		boosterEnabled: false,
		turnsPerReward: 3
	}));
	const entered = session.enter(target, [{ id: 'card', word: 'בית', contentRevision: '1:בית' }]);
	if (entered.isErr()) throw new Error(entered.error.kind);
	await expect.poll(() => session.state?.phase).toBe('answering');
	const state = session.state;
	if (!state?.current) throw new Error('missing occurrence');
	session.dispatch({
		type: 'edit',
		generation: state.generation,
		occurrenceId: state.current.occurrenceId,
		value: 'ב',
		source: 'physical',
		now: 1
	});
	// הזרקת כשל goto באותו ממשק שמוזרק ל-root במוצר.
	navigation = createSessionNavigation(session, async (destination) => {
		targets.push(destination);
		if (destination.startsWith('/admin')) session.pause();
		throw new Error('injected goto failure');
	});
});
afterEach(() => {
	cleanup();
	navigation.dispose();
	session.dispose();
});

describe('goto failure in the actual route UI', () => {
	it('keeps game input and progress when exit fails', async () => {
		const screen = render(NavigationHarness, { session, navigation, mode: 'game' });
		cleanup = () => screen.unmount();
		const input = screen.getByRole('textbox', { name: language.game.inputLabel });
		await expect.element(input).toBeEnabled();
		await screen.getByRole('button', { name: language.exitLabel, exact: true }).click();
		await expect
			.element(screen.getByRole('alert'))
			.toHaveTextContent(language.game.navigationFailed);
		await expect.element(input).toHaveValue('ב');
		await expect.element(input).toBeEnabled();
		expect(session.state?.completedCount).toBe(0);
		expect(targets).toEqual(['/select/qa-session/qa-box']);
	});
	it('resumes usable game input when gated admin entry fails', async () => {
		const screen = render(NavigationHarness, { session, navigation, mode: 'game' });
		cleanup = () => screen.unmount();
		const input = screen.getByRole('textbox', { name: language.game.inputLabel });
		await expect.element(input).toBeEnabled();
		const gate = screen.getByRole('button', { name: language.settingsLabel, exact: true });
		await gate.click();
		await new Promise((resolve) => setTimeout(resolve, 1100));
		await gate.dblClick({ delay: 100 });
		await expect
			.element(screen.getByRole('alert'))
			.toHaveTextContent(language.game.navigationFailed);
		await expect.element(input).toHaveValue('ב');
		await expect.element(input).toBeEnabled();
		expect(session.state?.phase).toBe('answering');
		expect(targets).toHaveLength(1);
	});
	it('keeps the paused game snapshot and retry link when admin return fails', async () => {
		route.href = 'http://localhost/admin/settings?returnUrl=' + encodeURIComponent(target);
		const screen = render(NavigationHarness, { session, navigation, mode: 'admin' });
		cleanup = () => screen.unmount();
		await expect.poll(() => session.state?.phase).toBe('paused');
		const snapshot = session.state;
		const back = screen.getByRole('link', { name: language.admin.returnGame, exact: true });
		await back.click();
		await expect
			.element(screen.getByRole('alert'))
			.toHaveTextContent(language.game.navigationFailed);
		await expect.element(back).toHaveAttribute('href', target);
		expect(session.state).toBe(snapshot);
		expect(session.state?.typedValue).toBe('ב');
		expect(targets).toEqual([target]);
	});
});

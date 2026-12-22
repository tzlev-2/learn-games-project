import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
	boosterService,
	createProfile,
	getActiveProfile,
	setActiveProfile
} from 'learn-booster-kit';
import { ALL_VOWELS, DEFAULT_LETTER_IDS } from 'learn-booster-kit/content/hebrew-letters';
import type { LearningEvent } from 'learning-core';
import type { EventSink } from 'learning-kit/tracker';
import { gameState as game } from './game-state.svelte';
import { setTeacherCapture } from './learning';
import { currentProvider, DEFAULT_SETTINGS, setSettings, settings } from './settings.svelte';
import { speak } from '../utils/tts';

vi.hoisted(() => vi.useFakeTimers({ now: 1000, toFake: ['Date', 'setTimeout', 'clearTimeout'] }));
vi.mock('../utils/tts', () => ({ speak: vi.fn() }));
vi.mock('../utils/sound', () => ({ playSuccess: vi.fn(), playError: vi.fn(), playWin: vi.fn() }));

const received: LearningEvent[] = [];
const record: EventSink = async (events) => {
	received.push(...events);
	return true;
};
const wrong = () => game.board.find((card) => card.id !== game.target!.id)!;
const ids = () => game.board.map((card) => card.id);

beforeEach(() => {
	vi.spyOn(console, 'log').mockImplementation(() => {});
	received.length = 0;
	setTeacherCapture(() => record);
	setSettings(
		{
			...DEFAULT_SETTINGS,
			avoidSimilar: false,
			boosterEnabled: false,
			gridSize: '2x3',
			contentSelections: { 'hebrew-letters': { letters: ['ba', 'ga'], vowels: ['patah', 'none'] } },
			cooldownMs: 100
		},
		'general'
	);
});

afterEach(() => {
	vi.clearAllTimers();
	vi.clearAllMocks();
	vi.restoreAllMocks();
	setTeacherCapture(() => undefined);
});
afterAll(() => vi.useRealTimers());

it('מדווח על טעות ותיקון באותו לוח חלקי, וסופר רק לחיצות שהתקבלו', () => {
	const start = Date.now();
	game.resetGame();
	const board = ids();
	expect([...board].sort()).toEqual(['b__none', 'ba', 'g__none', 'ga']);
	const target = game.target!;
	const other = wrong();
	vi.advanceTimersByTime(8);
	game.handleClick(other);
	game.handleClick(target);
	expect(received).toHaveLength(1);
	vi.advanceTimersByTime(100);
	game.handleClick(target);
	game.handleClick(target);
	expect(game.score).toBe(1);
	expect(received).toHaveLength(2);
	const [first, second] = received;
	const fixed = {
		question: expect.any(String),
		target: target.id,
		boardVersion: 1,
		board: JSON.stringify(board),
		grid: '2x3',
		voice: true
	};
	expect(first.type).toBe('question.attempt');
	expect(first.at).toBe(start + 8);
	expect(first.data).toEqual({
		...fixed,
		selected: other.id,
		correct: false,
		attempt: 1,
		elapsedMs: 8
	});
	expect(second.at).toBe(start + 108);
	expect(second.data).toEqual({
		...fixed,
		question: first.data.question,
		selected: target.id,
		correct: true,
		attempt: 2,
		elapsedMs: 108
	});
	vi.advanceTimersByTime(910);
	game.handleClick(game.target!);
	const third = received[2];
	expect(third.data).toMatchObject({
		attempt: 1,
		correct: true,
		elapsedMs: 10,
		board: fixed.board
	});
	expect(third.data.question).not.toBe(first.data.question);
	expect(new Set(received.map((e) => e.session)).size).toBe(1);
	expect(new Set(received.map((e) => e.id)).size).toBe(3);
});

it('שומר את הסדר בלוח גדול ומוודא שגם 16 המזהים הארוכים ביותר עומדים בגבול התעבורה', () => {
	const selection = { letters: [...DEFAULT_LETTER_IDS], vowels: ALL_VOWELS.map((v) => v.code) };
	const longest = currentProvider()
		.generateDeck(selection, {})
		.map((item) => item.id)
		.sort((a, b) => b.length - a.length)
		.slice(0, 16);
	expect(JSON.stringify(longest).length).toBeLessThanOrEqual(1024);
	settings.contentSelections = { 'hebrew-letters': selection };
	settings.gridSize = '4x4';
	settings.autoSpeakOnNewRound = false;
	game.resetGame();
	expect(game.board).toHaveLength(16);
	game.handleClick(game.target!);
	expect(received[0].data).toMatchObject({
		board: JSON.stringify(ids()),
		grid: '4x4',
		voice: false
	});
});

it('לוכד יעד רק באיפוס ומשאיר טעות ללא תיקון במפגש המקורי', () => {
	let sink: EventSink | undefined;
	const capture = vi.fn(() => sink);
	setTeacherCapture(capture);
	game.resetGame();
	sink = record;
	game.handleClick(wrong());
	expect(received).toEqual([]);
	game.resetGame();
	const stale = game.target!;
	game.handleClick(wrong());
	const next: LearningEvent[] = [];
	sink = async (events) => {
		next.push(...events);
		return true;
	};
	vi.advanceTimersByTime(100);
	game.handleClick(wrong());
	expect(received.map((e) => e.data.attempt)).toEqual([1, 2]);
	game.resetGame();
	game.handleClick(stale);
	game.handleClick(game.target!);
	expect(capture).toHaveBeenCalledTimes(3);
	expect(next).toHaveLength(1);
	expect(next[0].session).not.toBe(received[0].session);
	expect(next[0].data.attempt).toBe(1);
});

it('מפסיק דיווח אחרי החלפת פרופיל גם אם חוזרים מיד לפרופיל הקודם', () => {
	const first = getActiveProfile()!;
	const second = createProfile({ name: 'test-2' });
	game.resetGame();
	game.handleClick(wrong());
	vi.advanceTimersByTime(100);
	setActiveProfile(second.id);
	setActiveProfile(first.id);
	game.handleClick(game.target!);
	vi.advanceTimersByTime(900);
	game.handleClick(game.target!);
	expect(received).toHaveLength(1);
	game.resetGame();
	game.handleClick(game.target!);
	expect(received).toHaveLength(2);
	expect(received[1].session).not.toBe(received[0].session);
});

it('כשל בבחירת היעד בתחילת משחק משאיר את המשחק פעיל בלי לחזור ליעד הישן', () => {
	game.resetGame();
	setTeacherCapture(() => {
		throw new Error('device unavailable');
	});
	game.resetGame();
	game.handleClick(game.target!);
	expect(game.score).toBe(1);
	expect(received).toEqual([]);
});

it('איפוס מבטל השהיה, רעידה, הקראה ומעבר לשאלה ממשחק קודם', () => {
	game.resetGame();
	game.handleClick(wrong());
	vi.advanceTimersByTime(40);
	game.resetGame();
	game.handleClick(wrong());
	vi.advanceTimersByTime(60);
	expect(game.status).toBe('COOLDOWN');
	vi.advanceTimersByTime(40);
	game.handleClick(game.target!);
	game.resetGame();
	vi.advanceTimersByTime(500);
	game.handleClick(wrong());
	vi.advanceTimersByTime(50);
	expect(game.shakingId).not.toBeNull();
	vi.advanceTimersByTime(400);
	expect(game.round).toBe(1);
	expect(speak).toHaveBeenCalledExactlyOnceWith(game.target!.speak);
	game.handleClick(game.target!);
	expect(received.at(-1)?.data).toMatchObject({ attempt: 2, elapsedMs: 950 });
});

it('סיום חיזוק ישן אינו מחליף את הלוח או את השאלה של המשחק החדש', async () => {
	let finish!: () => void;
	const reward = new Promise<void>((resolve) => {
		finish = resolve;
	});
	vi.spyOn(boosterService, 'triggerReward').mockReturnValue(reward);
	settings.boosterEnabled = true;
	settings.questionsPerBoard = 1;
	settings.voiceEnabled = false;
	game.resetGame();
	game.handleClick(game.target!);
	vi.advanceTimersByTime(900);
	expect(game.status).toBe('REWARD');
	game.resetGame();
	game.handleClick(wrong());
	finish();
	await reward;
	expect(game.status).toBe('COOLDOWN');
	vi.advanceTimersByTime(100);
	game.handleClick(game.target!);
	expect(received[2].data).toMatchObject({
		question: received[1].data.question,
		attempt: 2,
		voice: false
	});
});

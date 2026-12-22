import { expect, it } from 'bun:test';
import { get } from 'svelte/store';
import type { LearningEvent } from 'learning-core';
import { createLearningTracker } from '../src/tracker';
import { memoryStorage } from '../src/storage';

const target = { id: 'a', display: 'A' };
function fixture() {
	let id = 'one',
		n = 0;
	const storage = memoryStorage();
	const options = {
		learner: () => ({ id, name: id }),
		gameId: 'test',
		skillId: 'notes',
		storage,
		uid: () => String(++n),
		now: () => n,
	};
	return {
		options,
		tracker: createLearningTracker(options),
		switchTo: (next: string) => (id = next),
	};
}
it('serializes retries, persists by learner, game and skill and ignores stale sessions', async () => {
	const { options, tracker, switchTo } = fixture();
	await tracker.setTracking(true);
	const q = tracker.startSession().startQuestion({ target });
	await Promise.all([q.recordAttempt({ ...target, correct: false }), q.recordAttempt(target)]);
	const clone = createLearningTracker(options);
	await clone.load();
	expect(clone.currentHistory()?.questions[0].choices).toHaveLength(2);
	for (const patch of [{ gameId: 'other' }, { skillId: 'other' }]) {
		const other = createLearningTracker({ ...options, ...patch });
		await other.load();
		expect(other.currentHistory()?.questions).toEqual([]);
	}
	switchTo('two');
	await tracker.setTracking(true);
	await q.recordAttempt(target);
	expect(tracker.currentHistory()?.questions).toEqual([]);
	switchTo('one');
	await tracker.load();
	expect(tracker.currentHistory()?.questions).toHaveLength(1);
	await tracker.clear();
	await tracker.setTracking(true);
	await q.recordAttempt(target);
	expect(tracker.currentHistory()?.questions).toEqual([]);
});
it('stores timed notes without a board, preserves snapshots and respects pause', async () => {
	const { tracker } = fixture();
	const notes = [{ pitch: 60, startMs: 120, durationMs: 400 }];
	await tracker.setTracking(true);
	const q = tracker.startSession().startQuestion({ target, expectedNotes: notes });
	await q.recordAttempt({ ...target, notes, correct: false });
	notes[0].pitch = 42;
	await tracker.setTracking(false);
	await q.recordAttempt(target);
	await tracker.load();
	const saved = tracker.currentHistory()?.questions[0];
	expect(saved?.expectedNotes?.[0].pitch).toBe(60);
	expect(saved?.choices[0].notes?.[0].pitch).toBe(60);
	expect(saved?.choices).toHaveLength(1);
});
it('retains the original browser data and reports corrupt or unavailable storage', async () => {
	const { options } = fixture();
	const legacy = createLearningTracker({ ...options, storageKey: () => 'old' });
	await options.storage.update('old', () => ({ enabled: true, questions: [] }));
	await legacy
		.startSession()
		.startQuestion({ target, voice: true, board: [target] })
		.recordAttempt(target);
	expect(legacy.currentHistory()?.questions).toHaveLength(1);
	await options.storage.update('old', () => 'bad');
	await legacy.setTracking(true);
	expect(get(legacy).failed).toBe(true);
	expect(await options.storage.read('old')).toBe('bad');
	const broken = createLearningTracker({
		...options,
		storage: { ...options.storage, read: async () => Promise.reject() },
	});
	await broken.load();
	expect(get(broken).failed).toBe(true);
});

it('recommends only available items in the same context while tracking is active', async () => {
	const { options } = fixture();
	const tracker = createLearningTracker({ ...options, adaptive: true });
	await tracker.setTracking(true);
	await tracker.setAdaptive(true);
	const q = tracker.startSession().startQuestion({ target, context: 'rhythm' });
	await q.recordAttempt({ ...target, correct: false });
	expect(tracker.recommendTarget([target], 'rhythm')).toEqual(target);
	expect(tracker.recommendTarget([], 'rhythm')).toBeUndefined();
	expect(tracker.recommendTarget([target], 'pitch')).toBeUndefined();
	await tracker.setTracking(false);
	expect(tracker.recommendTarget([target], 'rhythm')).toBeUndefined();
});

import { salad } from 'learning-evaluators';
it('rejects invalid batches atomically and persists events and thresholds only for the active learner', async () => {
	const { options, switchTo } = fixture();
	const tracker = createLearningTracker({ ...options, evaluator: salad });
	const signal = { type: 'task.action', data: { action: 'tomato' } };
	const session = tracker.startSession();
	expect(await session.emit(signal)).toBe(false);
	await tracker.setTracking(true);
	expect(await session.emitBatch([signal, { type: 'unknown', data: {} }])).toBe(false);
	expect(tracker.currentHistory()?.events).toBeUndefined();
	expect(await session.emit(signal)).toBe(true);
	await tracker.setGoal('accuracy', 67);
	await tracker.setGoal('accuracy', 101);
	await tracker.load();
	expect(tracker.currentHistory()?.thresholds).toEqual({ accuracy: 67 });
	switchTo('two');
	await tracker.setTracking(true);
	expect(await session.emit(signal)).toBe(false);
	expect(tracker.currentHistory()?.events).toBeUndefined();
	switchTo('one');
	await tracker.load();
	expect(tracker.currentHistory()?.events).toHaveLength(1);
	await tracker.clear();
	expect(tracker.currentHistory()?.thresholds).toBeUndefined();
});

it('resumes an assessment only at the expected last event across tabs', async () => {
	const { options } = fixture();
	const tracker = createLearningTracker({ ...options, evaluator: salad });
	const other = createLearningTracker({ ...options, evaluator: salad });
	const signal = { type: 'task.action', data: { action: 'tomato' } };
	await tracker.setTracking(true);
	expect(await tracker.startSession({ afterId: null }).emit(signal)).toBe(true);
	const first = tracker.currentHistory()!.events![0];
	const cursor = { resumeId: first.session, afterId: first.id };
	expect(await other.startSession(cursor).emit(signal)).toBe(true);
	expect(await tracker.startSession(cursor).emit(signal)).toBe(false);
	expect(tracker.currentHistory()?.events?.map((e) => e.session)).toEqual([
		first.session,
		first.session,
	]);
});

it('validates original events before an independent destination and never reads a local profile', async () => {
	const { options } = fixture();
	const tracker = createLearningTracker({
		...options,
		learner: () => {
			throw new Error('unexpected local access');
		},
		evaluator: { accepts: (e) => e.type === 'valid', measure: () => ({}), metrics: [] },
	});
	const received: unknown[] = [];
	const session = tracker.startEventSession(async (events) => {
		received.push(...events);
		return true;
	});
	expect(await session.emit({ type: 'invalid', data: {} })).toBe(false);
	expect(
		await session.emitBatch([
			{ type: 'valid', data: { n: 1 }, at: 123 },
			{ type: 'valid', data: { n: 2 } },
		]),
	).toBe(true);
	expect(received).toEqual([
		{ session: '1', id: '3', type: 'valid', data: { n: 1 }, at: 123 },
		{ session: '1', id: '4', type: 'valid', data: { n: 2 }, at: 4 },
	]);
});

it('captures rapid choices synchronously before local load or confirmation, sharing ids but not data', async () => {
	const { options } = fixture();
	let time = 100;
	const read = Promise.withResolvers<void>();
	const confirmation = Promise.withResolvers<boolean>();
	const tracker = createLearningTracker({
		...options,
		now: () => time,
		storage: {
			...options.storage,
			async read(key) {
				await read.promise;
				return options.storage.read(key);
			},
		},
	});
	await tracker.setTracking(true);
	const received: LearningEvent[] = [];
	const session = tracker.startSession(undefined, async (events) => {
		received.push(...events);
		return confirmation.promise;
	});
	const other = { id: 'ba', display: 'B' };
	const details = { boardVersion: 1, board: '["a","ba"]', grid: '2x3', voice: false };
	const board = [target, other];
	const q = session.startQuestion({ target, board, voice: false }, details);
	board.reverse();
	details.board = '[]';
	time = 101;
	const first = q.recordAttempt(other);
	time = 107;
	const second = q.recordAttempt(target);
	time = 5000;
	expect(received.map((e) => [e.at, e.data.elapsedMs, e.data.attempt, e.data.correct])).toEqual([
		[101, 1, 1, false],
		[107, 7, 2, true],
	]);
	expect(received.map((e) => e.data.board)).toEqual(['["a","ba"]', '["a","ba"]']);
	expect(received[1].data.question).toBe(received[0].data.question);
	expect(received[1].id).not.toBe(received[0].id);
	const saved = Promise.withResolvers<void>();
	const stop = tracker.subscribe(({ history }) => {
		if (history?.events?.length === 2) saved.resolve();
	});
	read.resolve();
	await saved.promise;
	stop();
	const history = tracker.currentHistory()!;
	expect(history.questions).toHaveLength(1);
	expect(history.questions[0]).toMatchObject({
		id: received[0].data.question,
		at: 100,
		board: [target, other],
		choices: [
			{ ...other, elapsedMs: 1 },
			{ ...target, elapsedMs: 7 },
		],
	});
	expect(history.events?.map((e) => [e.id, e.session, e.at])).toEqual(
		received.map((e) => [e.id, e.session, e.at]),
	);
	expect(history.events?.[0].data).not.toHaveProperty('board');
	confirmation.resolve(true);
	await Promise.all([first, second]);
});

it('keeps independent attempts across local opt-in, pause and clear, then stops on a profile switch', async () => {
	const { tracker, switchTo } = fixture();
	const received: LearningEvent[] = [];
	const session = tracker.startSession(undefined, async (events) => {
		received.push(...events);
		return true;
	});
	const q = session.startQuestion({ target });
	const wrong = { id: 'b', display: 'B' };
	await q.recordAttempt(wrong);
	expect(tracker.currentHistory()?.questions).toEqual([]);
	await tracker.setTracking(true);
	await q.recordAttempt(wrong);
	await tracker.setTracking(false);
	await q.recordAttempt(wrong);
	expect(tracker.currentHistory()?.questions[0].choices).toHaveLength(1);
	expect(tracker.currentHistory()?.events?.[0].data.attempt).toBe(1);
	await tracker.clear();
	await q.recordAttempt(target);
	expect(received.map((e) => e.data.attempt)).toEqual([1, 2, 3, 4]);
	switchTo('two');
	await q.recordAttempt(target);
	await tracker.load();
	switchTo('one');
	await tracker.load();
	await session.startQuestion({ target }).recordAttempt(target);
	expect(received).toHaveLength(4);
	expect(tracker.currentHistory()?.questions).toEqual([]);
});

it('reports without a local learner beyond the local window and refuses to follow a new learner', async () => {
	const { options } = fixture();
	let learner: ReturnType<typeof options.learner> | undefined;
	const tracker = createLearningTracker({ ...options, learner: () => learner });
	const received: LearningEvent[] = [];
	const session = tracker.startSession(undefined, async (events) => {
		received.push(...events);
		return true;
	});
	for (let i = 0; i < 1001; i++) await session.startQuestion({ target }).recordAttempt(target);
	learner = options.learner();
	await session.startQuestion({ target }).recordAttempt(target);
	expect(new Set(received.map((event) => event.id)).size).toBe(1001);
	expect(new Set(received.map((event) => event.data.question)).size).toBe(1001);
	expect(new Set(received.map((event) => event.session)).size).toBe(1);
	expect(tracker.currentHistory()).toBeUndefined();
});

it('isolates storage errors in either direction and never forwards events already in local history', async () => {
	const { tracker, options } = fixture();
	await tracker.setTracking(true);
	await tracker.startSession().startQuestion({ target }).recordAttempt(target);
	const received: LearningEvent[] = [];
	const failing = tracker.startSession(undefined, async (events) => {
		received.push(...events);
		throw new Error('device storage');
	});
	await failing.startQuestion({ target }).recordAttempt(target);
	expect(tracker.currentHistory()?.questions).toHaveLength(2);
	const broken = createLearningTracker({
		...options,
		storage: { ...options.storage, read: async () => Promise.reject() },
	});
	const remote = broken.startSession(undefined, async (events) => {
		received.push(...events);
		return true;
	});
	await remote.startQuestion({ target }).recordAttempt(target);
	expect(get(broken).failure).toBe('storage');
	expect(received).toHaveLength(2);
	expect(received[0].id).toBe(tracker.currentHistory()?.events?.[1].id);
});

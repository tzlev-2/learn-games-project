import { expect, it } from 'bun:test';
import { get } from 'svelte/store';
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

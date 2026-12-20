import { answers } from 'learning-evaluators/answers';
import { writable, get } from 'svelte/store';
import {
	record,
	appendEvent,
	eventSchema,
	type Signal,
	type Evaluator,
	type LearningEvent,
	reviewQueue,
	type History,
	type Item,
	type Attempt,
	type Question,
} from 'learning-core';
import { indexedDbStorage, parse, type LearningStorage } from './storage';

export type Learner = { id: string; name: string };
export type Tracker = ReturnType<typeof createLearningTracker>;
export type TrackerOptions = {
	gameId: string;
	skillId: string;
	learner: () => Learner | undefined;
	onProfileChange?: (refresh: () => void) => () => void;
	storage?: LearningStorage;
	storageKey?: (learnerId: string) => string;
	adaptive?: boolean;
	evaluator?: Evaluator;
	now?: () => number;
	uid?: () => string;
};

const snapshot = ({ id, display }: Item) => ({ id, display });

export function createLearningTracker(options: TrackerOptions) {
	const {
		learner,
		storage = indexedDbStorage,
		now = Date.now,
		uid = () => crypto.getRandomValues(new Uint32Array(4)).join('-'),
	} = options;
	const key =
		options.storageKey ??
		((id: string) => JSON.stringify(['learning-v1', options.gameId, options.skillId, id]));
	const state = writable<{ profile?: Learner; history?: History; failed: boolean }>({ failed: false });
	let pending = Promise.resolve();
	let generation = 0;

	function currentHistory() {
		const current = get(state);
		return current.profile?.id === learner()?.id ? current.history : undefined;
	}

	// סדר פעולות קבוע גם בלחיצות מהירות. אין פרסום תוצאה של פרופיל שעזב.
	function run(action?: 'clear' | ((h: History) => History)) {
		const profile = learner();
		if (profile?.id !== get(state).profile?.id) {
			generation++;
			state.set({ profile: profile && { id: profile.id, name: profile.name }, failed: false });
		}
		if (!profile) return Promise.resolve();
		const version = generation;
		const id = key(profile.id);
		pending = pending.then(async () => {
			let history: History | undefined;
			try {
				if (action === 'clear') {
					await storage.remove(id);
					history = parse(undefined);
				} else if (action) {
					await storage.update(id, (raw) => {
						const previous = parse(raw);
						if (!previous) return raw;
						history = parse(action(previous));
						return history ?? raw;
					});
				} else history = parse(await storage.read(id));
			} catch {
				history = undefined;
			}
			if (generation === version && learner()?.id === profile.id) {
				state.set({ profile: { id: profile.id, name: profile.name }, history, failed: !history });
			}
		});
		return pending;
	}

	function startSession() {
		const profile = learner()?.id;
		const ready = run();
		const version = generation;
		const session = uid();
		async function emitBatch(signals: readonly (Signal & { at?: number })[]) {
			const evaluator = options.evaluator ?? answers;
			if (!evaluator || !signals.length || signals.length > 1000) return false;
			const events: LearningEvent[] = [];
			for (const signal of signals) {
				const event = {
					id: uid(),
					session,
					at: signal.at ?? now(),
					type: signal.type,
					data: { ...signal.data },
				};
				if (!eventSchema.allows(event) || !evaluator.accepts(event)) return false;
				events.push(event);
			}
			await ready;
			if (!profile || learner()?.id !== profile || version !== generation || !currentHistory()?.enabled)
				return false;
			await run((h) => (h.enabled ? events.reduce((next, e) => appendEvent(next, e), h) : h));
			return !!currentHistory()?.events?.some((e) => e.id === events[events.length - 1].id);
		}
		return {
			emit: (event: Signal) => emitBatch([event]),
			emitBatch,
			startQuestion(input: Pick<Question, 'target' | 'board' | 'voice' | 'context' | 'expectedNotes'>) {
				const at = now();
				const entry: Question = {
					...input,
					session,
					id: uid(),
					at,
					target: snapshot(input.target),
					...(input.board && { board: input.board.map(snapshot) }),
					choices: [],
					...(input.expectedNotes && { expectedNotes: input.expectedNotes.map((n) => ({ ...n })) }),
				};
				return {
					async recordAttempt(attempt: Attempt) {
						const choice = {
							...attempt,
							elapsedMs: attempt.elapsedMs ?? Math.max(0, now() - at),
							...(attempt.notes && { notes: attempt.notes.map((n) => ({ ...n })) }),
						};
						await ready;
						if (
							!profile ||
							learner()?.id !== profile ||
							version !== generation ||
							!currentHistory()?.enabled
						)
							return;
						entry.choices.push(choice);
						const next = { ...entry, choices: [...entry.choices] };
						const event = {
							id: uid(),
							session,
							at: now(),
							type: 'question.attempt',
							data: {
								question: entry.id,
								target: entry.target.id,
								selected: choice.id,
								correct: choice.correct ?? choice.id === entry.target.id,
								attempt: entry.choices.length,
								elapsedMs: choice.elapsedMs,
							},
						};
						await run((h) => (h.enabled ? appendEvent(record(h, next), event) : h));
					},
				};
			},
		};
	}

	return {
		subscribe: state.subscribe,
		evaluator: options.evaluator ?? answers,
		usesQuestions: !options.evaluator,
		setGoal(id: string, value: number) {
			const goal = (options.evaluator ?? answers).metrics.find((m) => m.id === id)?.goal;
			if (!goal || !Number.isFinite(value) || value < 0 || value > (goal.ceiling ?? Infinity))
				return Promise.resolve();
			return run((h) => ({ ...h, thresholds: { ...h.thresholds, [id]: value } }));
		},
		startSession,
		currentHistory,
		adaptive: !!options.adaptive,
		load: () => run(),
		connect() {
			void run();
			return options.onProfileChange?.(() => {
				void run();
			});
		},
		setTracking: (enabled: boolean) => run((h) => ({ ...h, enabled })),
		setAdaptive: (adaptive: boolean) => run((h) => ({ ...h, adaptive })),
		clear() {
			generation++;
			return run('clear');
		},
		recommendTarget(available: readonly Item[], context?: string) {
			const h = currentHistory();
			if (!h?.enabled || !h.adaptive) return;
			return reviewQueue(h.questions).find(
				(r) => r.context === context && available.some((a) => a.id === r.target.id),
			)?.target;
		},
	};
}

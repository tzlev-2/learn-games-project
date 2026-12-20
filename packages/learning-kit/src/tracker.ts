import { writable, get } from 'svelte/store';
import {
	record,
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
		return {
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
						await run((h) => record(h, next));
					},
				};
			},
		};
	}

	return {
		subscribe: state.subscribe,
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

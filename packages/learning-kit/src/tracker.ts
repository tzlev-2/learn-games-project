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
import {
	indexedDbStorage,
	accessHistory,
	type StorageFailure,
	type HistoryAction,
	type LearningStorage,
} from './storage';

export type Learner = { id: string; name: string };
export type EventSink = (events: readonly LearningEvent[]) => Promise<boolean>;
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
	const state = writable<{
		profile?: Learner;
		history?: History;
		failure?: StorageFailure;
		failed: boolean;
	}>({ failed: false });
	let pending = Promise.resolve();
	let generation = 0;
	// ניקוי היסטוריה מקומית אינו מבטל את בחירת המעקב ביעד עצמאי.
	let profileGeneration = 0;

	function currentHistory() {
		const current = get(state);
		return current.profile?.id === learner()?.id ? current.history : undefined;
	}

	// סדר פעולות קבוע גם בלחיצות מהירות. אין פרסום תוצאה של פרופיל שעזב.
	function run(action?: HistoryAction) {
		const profile = learner();
		if (profile?.id !== get(state).profile?.id) {
			generation++;
			profileGeneration++;
			state.set({ profile: profile && { id: profile.id, name: profile.name }, failed: false });
		}
		if (!profile) return Promise.resolve();
		const version = generation;
		const id = key(profile.id);
		pending = pending.then(async () => {
			const result = await accessHistory(
				storage,
				id,
				(event) =>
					(options.evaluator ?? answers).accepts(event) ||
					(!!options.evaluator && answers.accepts(event)),
				action,
			);
			if (generation === version && learner()?.id === profile.id) {
				state.set({
					profile: { id: profile.id, name: profile.name },
					history: result.ok ? result.history : undefined,
					failure: result.ok ? undefined : result.reason,
					failed: !result.ok,
				});
			}
		});
		return pending;
	}

	// מזהה, זמן ואימות נקבעים באותו מקור לפני בחירת חלון התצוגה או תור המסירה.
	function eventSession(session: string, save: EventSink) {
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
			return save(events);
		}
		return {
			emit: (event: Signal) => emitBatch([event]),
			emitBatch,
		};
	}

	/** יעד אופציונלי לניסיונות חדשים במפגש בלבד, ללא תלות בהפעלת המעקב המקומי. */
	function startSession(
		cursor?: { resumeId?: string; afterId: string | null },
		attemptSink?: EventSink,
	) {
		const profile = learner()?.id;
		const ready = run();
		const version = generation;
		const profileVersion = profileGeneration;
		const session = cursor?.resumeId ?? uid();
		let expected = cursor?.afterId;
		const source = eventSession(session, async (events) => {
			await ready;
			if (
				!profile ||
				learner()?.id !== profile ||
				version !== generation ||
				!currentHistory()?.enabled
			)
				return false;
			await run((h) => {
				// השוואה בתוך עסקת השמירה מונעת דריסה בין לשוניות.
				const last = h.events?.[h.events.length - 1];
				if (!h.enabled || (cursor && (last?.id ?? null) !== expected)) return h;
				if (cursor?.resumeId && last?.session !== session) return h;
				const next = events.reduce((history, e) => appendEvent(history, e), h);
				expected = events[events.length - 1].id;
				return next;
			});
			return !!currentHistory()?.events?.some((e) => e.id === events[events.length - 1].id);
		});
		return {
			...source,
			/** פרטי התצוגה מצורפים ליעד הנוסף בלבד, מחוץ למסמך ההיסטוריה המקומית. */
			startQuestion(
				input: Pick<Question, 'target' | 'board' | 'voice' | 'context' | 'expectedNotes'>,
				details?: Signal['data'],
			) {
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
				const evidence = { ...details };
				let attempts = 0;

				// הספירה המקומית כוללת רק בחירות כשהמעקב המקומי פעיל.
				async function saveLocal(choice: Attempt, event: LearningEvent) {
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
					const local = { ...event, data: { ...event.data, attempt: next.choices.length } };
					await run((h) => (h.enabled ? appendEvent(record(h, next), local) : h));
				}

				return {
					async recordAttempt(attempt: Attempt) {
						if (profileVersion !== profileGeneration || learner()?.id !== profile) return;
						const selectedAt = now();
						const choice = {
							...attempt,
							elapsedMs: attempt.elapsedMs ?? Math.max(0, selectedAt - at),
							...(attempt.notes && { notes: attempt.notes.map((n) => ({ ...n })) }),
						};
						const event = {
							id: uid(),
							session,
							at: selectedAt,
							type: 'question.attempt',
							data: {
								question: entry.id,
								target: entry.target.id,
								selected: choice.id,
								correct: choice.correct ?? choice.id === entry.target.id,
								attempt: ++attempts,
								elapsedMs: choice.elapsedMs,
							},
						};
						const local = saveLocal(choice, event);
						// מסירה בסדר הלחיצות, לפני המתנה לטעינה או כתיבה של היסטוריה מקומית.
						if (!attemptSink) return local;
						const report = { ...event, data: { ...evidence, ...event.data } };
						if (!eventSchema.allows(report) || !answers.accepts(report)) return local;
						try {
							await attemptSink([report]);
						} catch {
							// היעד אחראי לחיווי כשל מסירה. המשחק והשמירה המקומית ממשיכים.
						}
						return local;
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
		// יעד עצמאי עם בחירת מעקב משלו. אין קריאה או עדכון של פרופיל מקומי.
		startEventSession: (save: EventSink) => eventSession(uid(), save),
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

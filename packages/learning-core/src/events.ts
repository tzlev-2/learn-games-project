import { type } from 'arktype';

export const eventSchema = type({
	id: 'string > 0',
	session: 'string > 0',
	at: 'number >= 0',
	type: 'string > 0',
	data: 'Record<string, string | number | boolean>',
});
export type LearningEvent = typeof eventSchema.infer;
export type Signal = Pick<LearningEvent, 'type' | 'data'>;
export type Metric = {
	id: string;
	label: string;
	unit: string;
	goal?: { direction: 'min' | 'max'; value: number; ceiling?: number };
};
export type Evaluator = {
	accepts: (signal: Signal) => boolean;
	metrics: readonly Metric[];
	describe?: (event: LearningEvent) => string;
	measure: (events: readonly LearningEvent[]) => Partial<Record<string, number>>;
};
export const ledgerSchema = type({
	'events?': eventSchema.array(),
	'thresholds?': 'Record<string, number >= 0>',
	'partial?': 'string[]',
});
export type Ledger = typeof ledgerSchema.infer;

// מונעים כפילויות. אם תחילת מפגש יצאה מחלון האחסון, לא מסיקים ממנו עמידה ביעד.
export function appendEvent<T extends Ledger>(ledger: T, event: LearningEvent): T {
	const events = ledger.events ?? [];
	if (events.some((e) => e.id === event.id)) return ledger;
	const next = [...events, event];
	if (next.length <= 1000) return { ...ledger, events: next };
	const dropped = next.shift()!;
	const active = new Set(next.map((e) => e.session));
	const partial = [...new Set([...(ledger.partial ?? []), dropped.session])].filter((id) =>
		active.has(id),
	);
	return { ...ledger, events: next, partial };
}

export function evaluate(ledger: Ledger, evaluator: Evaluator) {
	const sessions = new Map<string, LearningEvent[]>();
	for (const event of ledger.events ?? []) {
		if (!evaluator.accepts(event)) continue;
		const list = sessions.get(event.session) ?? [];
		list.push(event);
		sessions.set(event.session, list);
	}
	return [...sessions].map(([id, events]) => {
		const partial = !!ledger.partial?.includes(id);
		const values = evaluator.measure(events);
		const results = evaluator.metrics.map((metric) => {
			const threshold = ledger.thresholds?.[metric.id] ?? metric.goal?.value;
			const value = values[metric.id];
			const met =
				partial || !metric.goal || threshold === undefined || value === undefined
					? undefined
					: metric.goal.direction === 'min'
						? value >= threshold
						: value <= threshold;
			return { metric, value, threshold, met };
		});
		return { id, at: events[0].at, partial, events, results };
	});
}

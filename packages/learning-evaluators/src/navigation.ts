import { type } from 'arktype';
import type { Evaluator, Signal } from 'learning-core';
import { labels as l } from './language';

const schema = type({ type: "'journey.start' | 'route.missed' | 'collision'", data: {} })
	.or({ type: "'purchase'", data: { cost: 'number >= 0' } })
	.or({ type: "'home.reached'", data: { meters: 'number > 0', reference: 'number > 0' } });
export const navigation: Evaluator = {
	accepts: (e) => schema.allows(e),
	describe: (e) => l.travel[e.type as keyof typeof l.travel],
	metrics: [
		{ id: 'items', label: l.items, unit: '', goal: { direction: 'min', value: 3 } },
		{ id: 'spent', label: l.spent, unit: l.coins, goal: { direction: 'max', value: 100 } },
		{ id: 'detours', label: l.detours, unit: '', goal: { direction: 'max', value: 2 } },
		{ id: 'collisions', label: l.collisions, unit: '', goal: { direction: 'max', value: 0 } },
		{ id: 'distance', label: l.distance, unit: '%' },
		{ id: 'seconds', label: l.time, unit: l.seconds },
	],
	measure(events) {
		const end = events.find((e) => e.type === 'home.reached');
		const purchases = events.filter((e) => e.type === 'purchase');
		return {
			items: purchases.length,
			spent: purchases.reduce((v, e) => v + Number(e.data.cost), 0),
			detours: events.filter((e) => e.type === 'route.missed').length,
			collisions: events.filter((e) => e.type === 'collision').length,
			distance: end
				? Math.round((100 * Number(end.data.meters)) / Number(end.data.reference))
				: undefined,
			seconds: end ? Math.round((end.at - events[0].at) / 1000) : undefined,
		};
	},
};
export const journey: (Signal & { offset: number })[] = [
	{ type: 'journey.start', data: {}, offset: 0 },
	{ type: 'route.missed', data: {}, offset: 74000 },
	{ type: 'collision', data: {}, offset: 125000 },
	{ type: 'purchase', data: { cost: 25 }, offset: 220000 },
	{ type: 'purchase', data: { cost: 30 }, offset: 235000 },
	{ type: 'purchase', data: { cost: 37 }, offset: 250000 },
	{ type: 'home.reached', data: { meters: 2450, reference: 2100 }, offset: 451000 },
];

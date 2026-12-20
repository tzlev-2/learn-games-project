import { gingimEvent } from './schemas/v4';
import type { Evaluator, Signal } from 'learning-core';
import { labels } from './language';

const signals = [
	{ game: 'tidy_up', trigger: 'makeNewTurn', type: 'turn.started' },
	{ game: 'touch_go', trigger: 'makeNewTurn', type: 'turn.started' },
	{ game: 'transport', trigger: 'playEndLevelAnimation', type: 'level.animation' },
] as const;
export function gingimSignal(game: string, trigger: string): Signal | undefined {
	const match = signals.find((s) => s.game === game && s.trigger === trigger);
	if (match) return { type: match.type, data: { game } };
}
export const gingim: Evaluator = {
	accepts: (e) => gingimEvent.allows(e),
	describe: (e) => {
		const signal = signals.find((s) => s.game === e.data.game);
		return signal ? labels[signal.game] : e.type;
	},
	metrics: signals.map((s) => ({ id: s.game, label: labels[s.game], unit: '' })),
	measure: (events) =>
		Object.fromEntries(
			signals.map((s) => [
				s.game,
				events.filter((e) => e.type === s.type && e.data.game === s.game).length,
			]),
		),
};

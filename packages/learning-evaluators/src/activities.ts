import { typingSignal, filteredSignal } from './schemas/typing-v4';
import type { Evaluator, LearningEvent } from 'learning-core';
import { activityText as t } from './language';
import { recallSignal, spellingSignal, readingSignal, puzzleSignal } from './schemas/activities-v4';

const count = (events: readonly LearningEvent[], kind: string) =>
	events.filter((e) => e.type === kind).length;
const total = (id: string, label: string) => ({ id, label, unit: '' });
const practiceMetrics = [
	total('completed', t.completed),
	total('errors', t.errors),
	total('hints', t.hints),
];
const attempts = (events: readonly LearningEvent[], kind: 'word' | 'recall') => ({
	completed: count(events, kind + '.completed'),
	errors: count(events, kind + '.error'),
	hints: count(events, kind + '.hint'),
});
export const recall: Evaluator = {
	accepts: (e) => recallSignal.allows(e),
	describe: (e) =>
		recallSignal.allows(e) ? t[e.type] + ' · ' + (e.data.guided ? t.guided : t.hidden) : e.type,
	metrics: practiceMetrics,
	measure: (events) => attempts(events, 'recall'),
};
export const spelling: Evaluator = {
	accepts: (e) => spellingSignal.allows(e) || typingSignal.allows(e) || filteredSignal.allows(e),
	describe: (e) =>
		typingSignal.allows(e) || filteredSignal.allows(e)
			? t[e.type] + ' · ' + e.data.word
			: spellingSignal.allows(e)
				? [t[e.type], e.data.word, e.data.beginner ? t.basic : t.regular].join(' · ')
				: e.type,
	metrics: [total('started', t.started), ...practiceMetrics],
	measure: (events) => ({ started: count(events, 'word.started'), ...attempts(events, 'word') }),
};
export const reading: Evaluator = {
	accepts: (e) => readingSignal.allows(e),
	describe: (e) =>
		readingSignal.allows(e)
			? [t[e.type], e.data.word, t.level + ' ' + e.data.level].join(' · ')
			: e.type,
	metrics: [
		total('views', t.views),
		total('unique', t.unique),
		total('images', t.images),
		total('repeats', t.repeats),
	],
	measure: (events) => {
		const shown = events.filter((e) => e.type === 'reading.shown');
		return {
			views: shown.length,
			unique: new Set(shown.map((e) => e.data.word)).size,
			images: count(events, 'reading.image'),
			repeats: count(events, 'reading.reveal'),
		};
	},
};
export const puzzle: Evaluator = {
	accepts: (e) => puzzleSignal.allows(e),
	describe: (e) =>
		puzzleSignal.allows(e)
			? t[e.type] + ' · ' + ('image' in e.data ? e.data.image : e.data.count)
			: e.type,
	metrics: [
		total('pieces', t.pieces),
		total('joins', t.joins),
		total('solved', t.solved),
		{ id: 'seconds', label: t.time, unit: t.seconds },
	],
	measure: (events) => {
		const start = events.find((e) => e.type === 'puzzle.ready'),
			end = events.find((e) => e.type === 'puzzle.solved');
		return {
			pieces: start ? Number(start.data.pieces) : undefined,
			joins: events
				.filter((e) => e.type === 'puzzle.joined')
				.reduce((n, e) => n + Number(e.data.count), 0),
			solved: Number(!!end),
			seconds: start && end ? Math.max(0, Math.round((end.at - start.at) / 1000)) : undefined,
		};
	},
};

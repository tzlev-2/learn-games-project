import { createLearningTracker, type TrackerOptions } from './tracker';

export function localLearning(options: Pick<TrackerOptions, 'gameId' | 'skillId' | 'evaluator'>) {
	const key = 'learning-learner:' + options.gameId;
	function learner() {
		try {
			const name = sessionStorage.getItem(key);
			return name ? { id: 'alias:' + name, name } : undefined;
		} catch {
			return undefined;
		}
	}
	const tracker = createLearningTracker({ ...options, learner });
	function choose(alias: string) {
		try {
			const name = alias.trim().normalize('NFC');
			if (name) sessionStorage.setItem(key, name);
			else sessionStorage.removeItem(key);
			void tracker.load();
			return true;
		} catch {
			return false;
		}
	}
	return { tracker, choose, learner };
}

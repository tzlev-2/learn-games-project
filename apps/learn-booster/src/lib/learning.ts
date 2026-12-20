import { createLearningTracker } from 'learning-kit/tracker';
import { gingim, gingimSignal } from 'learning-evaluators/gingim';
import { addProfilesListener, getActiveProfile, isCurrentStoredProfile } from './profile-manager';
import type { GameConfig } from './game-config';

export const learning = createLearningTracker({
	gameId: 'gingim',
	skillId: 'observations',
	evaluator: gingim,
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

// משתמשים רק באות שהמחזק כבר קיבל. לא שומרים כתובות, פרמטרים או תוכן מהדף.
export function observeGame(game: GameConfig) {
	const signal = gingimSignal(game.gameName, game.triggerFunc.name);
	if (!signal || !game.gameUrlPath || !location.pathname.startsWith(game.gameUrlPath)) return;
	const profile = getActiveProfile()?.id;
	if (!profile) return;
	const session = learning.startSession();
	return async () => {
		if (!isCurrentStoredProfile(profile)) return;
		await learning.load();
		if (isCurrentStoredProfile(profile)) await session.emit(signal);
	};
}

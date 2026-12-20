import { spelling } from 'learning-evaluators';
import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'wordys-game',
	skillId: 'spelling',
	evaluator: spelling,
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

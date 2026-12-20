import { recall } from 'learning-evaluators';
import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'passcode-practice',
	skillId: 'recall',
	evaluator: recall,
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

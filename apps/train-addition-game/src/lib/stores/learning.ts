import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'train-addition-game',
	skillId: 'addition',
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

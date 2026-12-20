import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'sort-cards-game',
	skillId: 'classification',
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

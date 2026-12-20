import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'lotto-game',
	skillId: 'pair-matching',
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
});

import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';

export const learning = createLearningTracker({
	gameId: 'find-letter-game',
	skillId: 'letter-recognition',
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
	adaptive: true,
	// שימור מפתח האחסון מהגרסה הראשונה.
	storageKey: (id) => 'find-letter:learning:v1:' + id,
});

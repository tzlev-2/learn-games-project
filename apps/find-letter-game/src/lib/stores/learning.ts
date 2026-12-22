import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker, type EventSink } from 'learning-kit/tracker';

let captureTeacher: () => EventSink | undefined = () => undefined;

/** המעטפת בוחרת יעד לפי הצימוד וההסכמה בתחילת המשחק הבא בלבד. */
export function setTeacherCapture(capture: () => EventSink | undefined) {
	captureTeacher = capture;
}

export const learning = createLearningTracker({
	gameId: 'find-letter-game',
	skillId: 'letter-recognition',
	learner: getActiveProfile,
	onProfileChange: addProfilesListener,
	adaptive: true,
	// שימור מפתח האחסון מהגרסה הראשונה.
	storageKey: (id) => 'find-letter:learning:v1:' + id,
});

let disconnect: (() => void) | undefined;

/** עוקבים אחר החלפות פרופיל גם כשמסך ההגדרות סגור, כולל יציאה וחזרה לאותו פרופיל. */
export function startGameSession() {
	disconnect ??= learning.connect();
	let sink: EventSink | undefined;
	try {
		sink = captureTeacher();
	} catch {
		// כשאין דרך לאמת את יעד הדיווח, המשחק המקומי עדיין זמין.
	}
	return learning.startSession(undefined, sink);
}

if (import.meta.hot) import.meta.hot.dispose(() => disconnect?.());

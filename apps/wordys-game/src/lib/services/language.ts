/**
 * שירות טקסטים — ריכוז המחרוזות שמוצגות למשתמש (ומוקראות ב-TTS).
 * קוד שעבר מיגרציה לקומפוננטות הקיט לוקח את הטקסטים מכאן.
 */

export const language = {
	// === מסך פתיחה ===
	gameTitle: "Wordy's",
	startSubtitle: "וורדי'ס - תרגול הקלדת מילים",
	startDescription:
		'מטרת המשחק היא ללמד ילדים עם צרכים מיוחדים להקליד מילים בשיטה גלובלית, שבה התלמיד לומד את תבנית המילה כדי לתקשר את צרכיו.',
	startButton: 'התחל',

	// === ניווט ===
	settingsLabel: 'הגדרות',
	exitLabel: 'יציאה',
	backLabel: '➡️ חזרה',

	// === בחירת כרטיסים ===
	startGameButton: 'התחל משחק! ▶',

	// === מסך סיום ===
	completionReplay: '🔄 שחק שוב',
	completionExit: '➡️ חזור למדף',
	completionReward: '🎁 המשך להפתעה',

	game: {
		progress: 'עד המחזק',
		roundProgress: 'מילים שהושלמו',
		preparing: 'מכינים את המשחק...',
		typeWord: 'הקלד את המילה...',
		inputLabel: 'הקלדת המילה',
		keyboard: 'מקלדת מסך',
		keyboardRows: ["פםןוטארק'", ',ףךלחיעכגדש', '.ץתצמנהבסז'],
		delete: 'מחק',
		space: 'רווח',
		hint: 'רמז',
		requestHint: 'קבל רמז',
		hintCooldown: 'ממתינים לרמז הבא',
		wellDone: 'כל הכבוד! 🎉',
		completed: 'סיימת את כל הקלפים בקופסה זו.',
		rewardFailed: 'המחזק לא הופעל. הזכאות נשמרה ואפשר לנסות שוב.',
		retryReward: 'נסה שוב את המחזק',
		audioFailed: 'לא הצלחנו להשמיע את כל המשוב. אפשר להמשיך לתרגל.',
		missingGame: 'המשחק לא נמצא (מדף או קופסה חסרים)',
		noCards: 'לא נבחרו כרטיסים למשחק זה.',
		chooseCards: 'חזרה לבחירת כרטיסים',
		imageUnavailable: 'אין כרטיסים עם תמונה תקינה בבחירה זו. יש לתקן את התמונות בניהול.',
		imagesExcluded: 'חלק מהכרטיסים שנבחרו ממתינים לתיקון תמונה ואינם משתתפים בתרגול.',
		loadingImages: 'בודקים תמונות...',
		navigationFailed: 'הניווט נכשל. המשחק נשמר ואפשר לנסות שוב.',
		returnInvalid: 'כתובת החזרה אינה תקינה. ניתן לחזור לבחירת כרטיסים.'
	},
	admin: {
		title: 'ממשק ניהול',
		returnGame: 'חזרה למשחק',
		shelves: 'ניהול מדפים',
		settings: 'הגדרות משחק'
	},
	settings: {
		title: 'הגדרות משחק',
		description: 'התאמת התרגול והמחזק לתלמיד',
		beginnerMode: 'מצב מתחילים',
		beginnerDescription: 'טעויות לא נכתבות, חיווי על כל אות נכונה וטשטוש אותיות עתידיות',
		wordDisplayMode: 'מצב תצוגת מילה',
		displayDescription: 'בחר כיצד תוצג המילה לתלמיד',
		hidden: 'מוסתר',
		letters: 'אותיות נפרדות',
		word: 'מילה שלמה',
		hintEnabled: 'מנגנון רמז',
		hintDescription: 'הצגת נורה לחשיפת המילה',
		hintDuration: 'משך הרמז (שניות)',
		hintCooldown: 'זמן צינון (שניות)',
		highlightCurrentChar: 'הדגשת אות נוכחית',
		highlightDescription: 'סימון האות שצריך להקליד כעת',
		errorFeedback: 'חיווי שגיאה',
		errorDescription: 'צליל, רעידה וצבע אדום בעת טעות',
		speakLetters: 'הקראת אותיות',
		speakDescription: 'הקראת האות בעת לחיצה על מקש',
		cardRepetitions: 'חזרות לכרטיס',
		repetitionsDescription: 'שינוי החזרות יחול בסבב הבא',
		unlimited: '♾️ ללא הגבלה',
		virtualKeyboardMode: 'מקלדת וירטואלית',
		keyboardDescription: 'הצג מקלדת על המסך',
		none: 'ללא',
		full: 'מלאה',
		focused: 'ממוקדת (רק אותיות רלוונטיות)',
		boosterEnabled: 'הפעלת חיזוקים',
		boosterDescription: 'הפעלת מנגנון חיזוקים לאחר הצלחה',
		autoBoosterLoop: 'לולאה אוטומטית',
		loopDescription: 'המשך לסבב הבא ושמירת יתרת ההצלחות למחזק',
		rewardType: 'סוג פרס',
		video: 'וידאו',
		app: 'אפליקציה',
		site: 'אתר',
		turns: 'תורות לחיזוק',
		turnsDescription: 'כל כמה מילים שהושלמו יופיע החיזוק',
		duration: 'משך החיזוק (שניות)',
		videoSource: 'מקור הווידאו',
		local: 'תיקייה מקומית (Fully Kiosk)',
		drive: 'גוגל דרייב',
		folder: 'קישור לתיקייה',
		folderPlaceholder: 'הדבק קישור לתיקיית דרייב...',
		siteUrl: 'כתובת האתר',
		appPackage: 'בחירת אפליקציה',
		packagePlaceholder: 'שם חבילה (למשל com.example.app)',
		chooseApp: 'בחר אפליקציה...',
		loadingApps: 'טוען רשימת אפליקציות...',
		noApps: 'לא נמצאו אפליקציות (האם Fully Kiosk פעיל?)',
		example: 'הפעל דוגמה',
		loading: 'טוען הגדרות...',
		invalid: 'הערך אינו תקין. ההגדרה הקודמת נשמרה.',
		storageError: 'לא ניתן לשמור את ההגדרות. ההגדרה הקודמת נשמרה.',
		conflict: 'ההגדרות השתנו בינתיים בטאב אחר. ההגדרה הקודמת נשמרה; נסו שוב.',
		videosFailed: 'הסרטונים לא נטענו. שגיאה: ',
		recovery: 'הנתונים המקוריים נשמרו לשחזור. העריכה חסומה כדי לא לדרוס אותם.',
		repaired: 'תוקנו הגדרות חסרות או לא תקינות. הנתון המקורי נשמר בגיבוי.',
		backupFailed: 'לא ניתן לשמור גיבוי. הנתון המקורי נשמר והעריכה חסומה.',
		previewFailed: 'לא ניתן להפעיל את הדוגמה. בדקו את הגדרות המחזק.'
	},

	// === הקראה (TTS) ===
	ttsWellDone: 'כל הכבוד!',

	/** שמות האותיות להקראה (אָלֶף, בֵּית...) */
	letterNames: {
		א: 'אָלֶף',
		ב: 'בֵּית',
		ג: 'גִּימֶל',
		ד: 'דָּלֶת',
		ה: 'הֵא',
		ו: 'וָו',
		ז: 'זַיִן',
		ח: 'חֵית',
		ט: 'טֵית',
		י: 'יוֹד',
		כ: 'כָּף',
		ך: 'כָּף סוֹפִית',
		ל: 'לָמֶד',
		מ: 'מֵם',
		ם: 'מֵם סוֹפִית',
		נ: 'נוּן',
		ן: 'נוּן סוֹפִית',
		ס: 'סָמֶך',
		ע: 'עַיִן',
		פ: 'פֵּא',
		ף: 'פֵּא סוֹפִית',
		צ: 'צָדִי',
		ץ: 'צָדִי סוֹפִית',
		ק: 'קוֹף',
		ר: 'רֵישׁ',
		ש: 'שִׁין',
		ת: 'תָּו'
	} as Record<string, string>
} as const;

/** תוכן, ניהול ובחירה — הודעות המורה מרוכזות לצד שפת המשחק. */
export const contentLanguage = {
	manageShelves: 'ניהול מדפים',
	addShelf: 'הוסף מדף',
	newShelf: 'שם מדף חדש...',
	openShelf: 'פתח מדף',
	addBox: 'הוסף קופסה',
	newBox: 'שם קופסה חדשה...',
	openBox: 'פתח קופסה',
	chooseShelf: 'בחר מדף',
	shelf: 'מדף',
	box: 'קופסה',
	boxes: 'קופסאות',
	cards: 'כרטיסים',
	shelfBoxes: 'קופסאות במדף',
	boxCards: 'כרטיסים בקופסה',
	cardList: 'רשימת כרטיסים',
	noShelves: 'אין עדיין מדפים. היכנס להגדרות כדי להוסיף.',
	noBoxes: 'אין עדיין קופסאות במדף זה.',
	noCards: 'אין כרטיסים בקופסה זו.',
	shelfMissing: 'המדף לא נמצא.',
	boxMissing: 'הקופסה לא נמצאה.',
	backToList: 'חזור לרשימה',
	back: '➡️ חזרה',
	save: 'שמור',
	cancel: 'ביטול',
	update: 'עדכן',
	add: 'הוסף',
	color: 'צבע',
	name: 'שם',
	edit: 'ערוך שם וצבע',
	editCard: 'ערוך כרטיס',
	deleteShelf: 'מחק מדף',
	deleteBox: 'מחק קופסה',
	deleteCard: 'מחק כרטיס',
	confirmShelf: 'האם אתה בטוח שברצונך למחוק מדף זה? כל הקופסאות והכרטיסים בתוכו יימחקו.',
	confirmBox: 'האם אתה בטוח שברצונך למחוק קופסה זו? כל הכרטיסים בתוכה יימחקו.',
	confirmCard: 'האם אתה בטוח שברצונך למחוק כרטיס זה?',
	cover: '🌟 יש תמונת כיסוי',
	setShelfCover: 'הגדר כתמונת כיסוי למדף',
	unsetShelfCover: 'בטל תמונת כיסוי למדף',
	setBoxCover: 'הגדר כתמונת כיסוי לקופסה',
	unsetBoxCover: 'בטל תמונת כיסוי לקופסה',
	newCard: 'הוספת כרטיס חדש',
	editingCard: 'עריכת כרטיס',
	word: 'מילה',
	wordExample: 'למשל: סוס',
	image: 'תמונה',
	preview: 'תצוגה מקדימה',
	loadingImage: 'טוען תמונה...',
	missingImage: 'אין תמונה לכרטיס',
	imageFailed: 'טעינת התמונה נכשלה',
	audioExplanation:
		'השמע נבחר אוטומטית לפי המילה. לאחר שינוי מילה נעשה שימוש בהקראה; בחירת קובץ שמע מותאם עדיין אינה נתמכת.',
	pendingImageExplanation: 'הכרטיס נשמר לעריכה, אך לא ישתתף בתרגול תמונה עד שתתוקן התמונה.',
	imageRequired: 'לכרטיס חדש יש לבחור תמונה תקינה.',
	invalidImage: 'לא ניתן לפענח את הקובץ כתמונה. בחר תמונה תקינה.',
	wordInvalid: 'יש להזין מילה או טקסט גלוי. תווי בקרה ותווים נסתרים אינם נתמכים.',
	saving: 'שומר...',
	deleting: 'מוחק...',
	loading: 'טוען...',
	retry: 'נסה שוב',
	storageFailed: 'השמירה נכשלה. הנתונים התקינים הקודמים נשמרו; הטופס נשאר פתוח לניסיון נוסף.',
	contentRecovery:
		'לא ניתן לקרוא את התוכן השמור. הנתונים המקוריים נשמרו ללא שינוי, והעריכה חסומה עד לשחזורם.',
	conflict:
		'התוכן השתנה מאז פתיחת העריכה. העתק את הטקסט שלך, טען מחדש ובדוק את השינוי לפני שמירה נוספת.',
	compensation:
		'הפעולה לא הושלמה וגם שחזור התמונה נכשל. נדרש שחזור של התמונות המפורטות לפני המשך העריכה.',
	missingContent: 'הפריט כבר אינו קיים. טען את התוכן מחדש.',
	navigationFailed: 'המעבר למסך המבוקש נכשל. נסה שוב.',
	selectAll: 'בחר הכל',
	clearSelection: 'נקה בחירה',
	selected: 'נבחרו',
	readyForPractice: 'זמינים לתרגול',
	selectionInvalid: 'הבחירה השמורה אינה תקינה ונשמרה ללא שינוי. בחר במפורש כרטיסים כדי להחליפה.',
	selectionMissing:
		'חלק מהכרטיסים בבחירה כבר אינם קיימים. יתר הבחירה נשמרה; לא נוספו כרטיסים אחרים.',
	selectionWriteFailed: 'שמירת הבחירה נכשלה. הבחירה הקודמת נשמרה.',
	unavailableSelected:
		'כרטיסים נבחרים ללא תמונה תקינה יישארו בבחירה אך לא ישתתפו בתרגול עד לתיקונם.',
	noReadySelection:
		'אין בבחירה תמונה תקינה לתרגול. אפשר לתקן את התמונות בניהול או לבחור כרטיסים אחרים.'
} as const;

export function contentErrorMessage(error: { kind: string; summary?: string }): string {
	if (error.kind === 'compensation') return contentLanguage.compensation;
	if (error.kind === 'conflict') return contentLanguage.conflict;
	if (error.kind === 'missing-content') return contentLanguage.missingContent;
	if (error.kind === 'image-required') return contentLanguage.imageRequired;
	if (error.kind === 'image') return contentLanguage.invalidImage;
	if (error.kind === 'validation') return contentLanguage.wordInvalid;
	return contentLanguage.storageFailed;
}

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
	backLabel: 'חזרה',

	// === בחירת כרטיסים ===
	startGameButton: 'התחל משחק!',

	// === מסך סיום ===
	completionReplay: 'שחק שוב',
	completionExit: 'חזור למדף',
	completionReward: 'המשך להפתעה',

	// === מסכי ניהול, בחירה ומשחק ===
	adminTitle: 'ממשק ניהול',
	returnToGame: 'חזרה למשחק',
	manageShelves: 'ניהול מדפים',
	gameSettings: 'הגדרות משחק',
	contentTransfer: {
		title: 'העברת תוכן',
		unlock: 'פתח העברת תוכן',
		locked: 'ייצוא וייבוא תוכן זמינים למורה לאחר פתיחת הנעילה.',
		description: 'העברת המדפים, הקופסאות, המילים, הבחירות והתמונות שהועלו בקובץ אחד.',
		export: 'ייצוא תוכן',
		import: 'ייבוא תוכן',
		file: 'קובץ תוכן לייבוא',
		replace:
			'הייבוא יחליף את כל התוכן הנוכחי. לפני ההחלפה יירד אוטומטית קובץ גיבוי של התוכן הקיים. יש לאפשר הורדות בדפדפן.',
		confirm: 'אני מאשר/ת להחליף את התוכן הנוכחי בתוכן הקובץ.',
		apply: 'הורד גיבוי והחלף תוכן',
		working: 'מעבד תוכן, נא להמתין...',
		exported: 'קובץ התוכן נשלח להורדה.',
		imported: 'התוכן יובא בהצלחה. הגיבוי של התוכן הקודם נשלח להורדה.',
		summary: (s: { shelves: number; boxes: number; words: number; images: number }) =>
			`${s.shelves} מדפים, ${s.boxes} קופסאות, ${s.words} מילים ו־${s.images} תמונות`,
		errors: {
			validation: 'קובץ התוכן אינו תקין או שגרסתו אינה נתמכת. התוכן הקיים לא השתנה.',
			read: 'קריאת התוכן נכשלה. יש לבדוק שהאחסון בדפדפן זמין ולנסות שוב.',
			download: 'הורדת הקובץ נכשלה. יש לאפשר הורדות ולנסות שוב.',
			backup: 'לא ניתן ליצור ולהוריד גיבוי של התוכן הנוכחי. הייבוא בוטל והתוכן לא השתנה.',
			write: 'שמירת התוכן נכשלה. התוכן הקודם נשמר. אפשר לפנות מקום בדפדפן ולנסות שוב.',
			rollback:
				'השמירה והשחזור נכשלו. יש לשמור את קובץ הגיבוי שהורד ולייבא אותו לאחר פתרון בעיית האחסון.',
			busy: 'העברת תוכן כבר מתבצעת. יש להמתין לסיומה.',
			cancelled: 'הייבוא בוטל. התוכן הקיים לא השתנה.',
			changed: 'התוכן נערך בזמן ההעברה. הייבוא בוטל; יש לנסות שוב בלי לערוך תוכן בחלון אחר.'
		}
	},
	generalSettings: 'הגדרות כלליות',
	loadingSettings: 'טוען הגדרות...',
	settingsInitError: 'טעינת ההגדרות נכשלה. אפשר לרענן את הדף ולנסות שוב.',
	settingsSaveError: 'שמירת ההגדרות נכשלה. אפשר לנסות שוב.',
	resetSettings: 'איפוס הגדרות המשחק',
	selectShelf: 'בחר מדף',
	noShelves: 'אין עדיין מדפים. היכנס להגדרות כדי להוסיף.',
	boxesCount: (count: number) => `${count} קופסאות`,
	cardsCount: (count: number) => `${count} כרטיסים`,
	shelfLabel: 'מדף:',
	boxLabel: 'קופסה:',
	loading: 'טוען...',
	shelfNotFound: 'המדף לא נמצא.',
	backToList: 'חזור לרשימה',
	emptyShelf: 'המדף הזה ריק...',
	boxNotFound: 'הקופסה לא נמצאה.',
	backToShelf: 'חזור למדף',
	selectAll: 'בחר הכל',
	clearSelection: 'נקה בחירה',
	selectedCount: (count: number) => `נבחרו: ${count}`,
	gameError: 'שגיאה',
	gameNotFound: 'המשחק לא נמצא (מדף או קופסה חסרים)',
	backToHome: 'חזור לדף הבית',
	noCards: 'אין כרטיסים',
	noSelectedCards: 'לא נבחרו כרטיסים למשחק זה.',
	untilReward: 'עד המחזק',
	completionTitle: 'כל הכבוד!',
	completionDescription: 'סיימת את כל הקלפים בקופסה זו.',
	hintToggleLabel: 'הפעלת מנגנון רמז',
	boosterToggleLabel: 'הפעלת חיזוקים',
	hintTitle: 'רמז',
	hintLabel: 'קבל רמז',
	deleteShelfConfirm: 'האם אתה בטוח שברצונך למחוק מדף זה? כל הקופסאות והכרטיסים בתוכו יימחקו.',
	newShelfPlaceholder: 'שם מדף חדש...',
	addShelf: 'הוסף מדף',
	createFirstShelf: 'אין עדיין מדפים. צור את המדף הראשון!',
	colorLabel: 'צבע:',
	save: 'שמור',
	cancel: 'ביטול',
	editNameColor: 'ערוך שם וצבע',
	deleteShelf: 'מחק מדף',
	hasCover: 'יש תמונת כיסוי',
	openShelf: 'פתח מדף',
	deleteBoxConfirm: 'האם אתה בטוח שברצונך למחוק קופסה זו? כל הכרטיסים בתוכה יימחקו.',
	boxesInShelf: 'קופסאות במדף:',
	shelfMissing: 'מדף לא נמצא',
	newBoxPlaceholder: 'שם קופסה חדשה...',
	addBox: 'הוסף קופסה',
	noBoxes: 'אין עדיין קופסאות במדף זה.',
	shelfCover: 'תמונת כיסוי למדף',
	setShelfCover: 'הגדר כתמונת כיסוי למדף',
	openBox: 'פתח קופסה',
	requestedShelfMissing: (id: string | undefined) => `המדף המבוקש לא נמצא (מזהה: ${id})`,
	imageSaveFailed: 'שמירת התמונה נכשלה. ראה Console.',
	deleteCardConfirm: 'האם אתה בטוח שברצונך למחוק כרטיס זה?',
	cardsInBox: 'כרטיסים בקופסה:',
	inShelf: (name: string) => `(במדף: ${name})`,
	boxMissing: 'קופסה לא נמצאת',
	editCard: 'עריכת כרטיס',
	addNewCard: 'הוספת כרטיס חדש',
	wordLabel: 'מילה',
	wordPlaceholder: 'למשל: סוס',
	imageLabel: 'תמונה',
	audioLabel: 'שמע (מתוך static/sounds)',
	noAudio: '-- ללא שמע --',
	update: 'עדכן',
	add: 'הוסף',
	preview: (isNew: boolean) => `תצוגה מקדימה${isNew ? ' (קובץ חדש)' : ' (תמונה קיימת)'}:`,
	cardList: (count: number) => `רשימת כרטיסים (${count})`,
	emptyBox: 'אין כרטיסים בקופסה זו.',
	boxCover: 'תמונת כיסוי לקופסה',
	setBoxCover: 'הגדר כתמונת כיסוי לקופסה',
	editCardLabel: 'ערוך כרטיס',
	deleteCard: 'מחק כרטיס',

	// === הגדרות המשחק: הסדר, הניסוח וההתניות המקוריים ===
	settingsFields: {
		beginnerMode: {
			label: 'מצב מתחילים',
			description: 'טעויות לא נכתבות, חיווי על כל אות נכונה וטשטוש אותיות עתידיות'
		},
		wordDisplayMode: { label: 'מצב תצוגת מילה', description: 'בחר כיצד תוצג המילה לתלמיד' },
		hintEnabled: { label: 'מנגנון רמז', description: 'הצגת נורה לחשיפת המילה' },
		hintDuration: { label: 'משך הרמז (שניות)', description: 'כמה זמן המילה תהיה גלויה' },
		hintCooldown: { label: 'זמן צינון (שניות)', description: 'זמן המתנה בין רמז לרמז (0 = ללא)' },
		highlightCurrentChar: { label: 'הדגשת אות נוכחית', description: 'סימון האות שצריך להקליד כעת' },
		errorFeedback: { label: 'חיווי שגיאה', description: 'רעידה וצבע אדום בעת טעות' },
		speakLetters: { label: 'הקראת אותיות', description: 'הקראת האות בעת לחיצה על מקש' },
		cardRepetitions: { label: 'חזרות לכרטיס', description: 'כמה פעמים כל כרטיס יופיע במשחק' },
		virtualKeyboardMode: { label: 'מקלדת וירטואלית', description: 'הצג מקלדת על המסך' },
		boosterEnabled: {
			label: 'חיזוקים (Gingim Booster)',
			description: 'הפעלת מנגנון חיזוקים לאחר הצלחה'
		},
		autoBoosterLoop: { label: 'לולאה אוטומטית', description: 'הפעלת מחזק וחזרה אוטומטית למשימה' },
		wordsPerBooster: { label: 'מילים לחיזוק', description: 'מספר מילים שיש להשלים כדי לקבל חיזוק' }
	},
	wordDisplayOptions: { hidden: 'מוסתר', letters: 'אותיות נפרדות', word: 'מילה שלמה' },
	keyboardOptions: { none: 'ללא', full: 'מלאה', focused: 'ממוקדת (רק אותיות רלוונטיות)' },
	unlimited: 'ללא הגבלה',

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

/**
 * שירות טקסטים — ריכוז המחרוזות שמוצגות למשתמש (ומוקראות ב-TTS).
 * קוד שעבר מיגרציה לקומפוננטות הקיט לוקח את הטקסטים מכאן.
 */

export const language = {
	pageTitle: 'משחק מיון כרטיסים',
	pageDescription: 'משחק חינוכי לתרגול מיון כרטיסים לקטגוריות',

	// === Header ===
	homeLabel: 'חזרה לתפריט',
	settingsLabel: 'הגדרות',
	cardsLabel: 'כרטיס:',
	correctLabel: 'נכון:',

	// === מסך פתיחה ===
	gameTitle: 'מיון כרטיסים',
	startSubtitle: 'גרור את הכרטיסים לארגז הנכון!',
	choosePackLabel: 'בחר נושא:',
	startButton: 'התחל לשחק',

	// === משחק ===
	cooldownMessage: 'המתן...',

	// === הקראה (TTS) ===
	ttsWellDone: 'כל הכבוד!',
	ttsWrong: 'לא נכון, נסה שוב',

	// === מסך הגדרות ===
	settingsPageTitle: 'הגדרות - מיון כרטיסים',
	settingsHeading: 'הגדרות',
	backLabel: 'חזרה',
	gameModeLabel: 'מצב משחק',
	gameModeManual: 'ידני — כפתור "הבא"',
	gameModeContinuous: 'רציף — מעבר אוטומטי',
	gamePageTitle: 'מיון כרטיסים - משחק',
	cardsProgress: 'כרטיסים',
	remainingCards: (count: number) => `נותרו ${count} כרטיסים`,
	correctFeedback: 'נכון!',
	gameComplete: 'סיימת!',
	roundComplete: 'כל הכבוד!',
	correctCount: 'נכון',
	wrongCount: 'טעויות',
	playAgain: 'שחק שוב',
	nextRound: 'סיבוב הבא',
	rewardTitle: 'מגיע לך פרס!',
	getReward: 'קבל פרס',
	settingsLoading: 'טוען הגדרות...',
	initializationError: 'לא ניתן לטעון את ההגדרות. יש לרענן ולנסות שוב.',
	saveError: 'לא ניתן לשמור את ההגדרות. יש לנסות שוב.',
	contentPackLabel: 'חבילת תוכן',
	cardsPerRoundLabel: (count: number) => `כרטיסים בסיבוב: ${count}`,
	cooldownLabel: (ms: number) => `שניות המתנה בטעות: ${(ms / 1000).toFixed(0)}`,
	resetCooldownLabel: 'איפוס טיימר בלחיצה',
	resetCooldownDescription: 'גרירה בזמן המתנה מאפסת את הספירה',
	shuffleCardsLabel: 'ערבוב כרטיסים',
	shuffleRoundsLabel: 'ערבוב סיבובים',
	voiceLabel: 'הקראת משוב',
	voiceDescription: 'הקראת "כל הכבוד" / "נסה שוב" בקול',
	boosterLabel: 'חיזוקים (Gingim Booster)',
	boosterDescription: 'הפעלת מנגנון חיזוקים לאחר הצלחה',
	resetLabel: 'איפוס להגדרות ברירת מחדל'
} as const;

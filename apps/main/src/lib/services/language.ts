export const language = {
	pageTitle: 'משחקי הלמידה',
	heroTitle: 'בוחרים משחק',
	heroDescription: 'קריאה, חשבון וחשיבה. במה נתרגל היום?',
	gamesCountLabel: 'פעילויות',
	openGameLabel: 'מתחילים',
	openDevLabel: 'גרסת פיתוח',
	newTabLabel: 'נפתח בלשונית חדשה',
	staffToolsLabel: 'כלים לצוות ולפיתוח',
	staffToolsDescription: 'גרסאות פיתוח ותיקיות המקור של המשחקים',
	footerNote: 'כל אחד לומד בקצב שלו',
	pair: {
		title: 'חיבור למורה',
		loading: 'בודקים את הקישור…',
		ask: 'לחבר את המכשיר הזה לתלמיד',
		confirm: 'חיבור',
		connected: 'המכשיר מחובר לתלמיד',
		already: 'המכשיר הזה כבר מחובר לתלמיד',
		replace: 'ניתוק וחיבור לפי הקישור החדש',
		replaceWarning: 'הניתוק ימחק מהמכשיר את התרגולים שהורדו ודיווחים שטרם נשלחו למורה.',
		games: 'בוחרים משחק',
		tracking: 'כדי שהתרגול יופיע בדוח המורה, נכנסים בכל משחק להגדרות, אל "חיבור למורה", ומפעילים את השליחה.',
		wordys: 'פתיחת Wordys',
		letters: 'פתיחת "איפה האות?"',
		retry: 'ניסיון נוסף',
		missing: 'הקישור אינו שלם. כדאי להעתיק אותו שוב מאזור המורים.',
		expired: 'הקישור כבר נוצל או שפג תוקפו. אפשר ליצור קישור חדש באזור המורים.',
		failed: 'החיבור לא הושלם. כדאי לבדוק את הרשת ולנסות שוב.',
		storage: 'הדפדפן לא מאפשר לשמור את החיבור. כדאי לצאת מגלישה פרטית ולנסות שוב.'
	},
	categories: {
		reading: 'קריאה ושפה',
		math: 'חשבון',
		thinking: 'חשיבה ומיון',
		memory: 'זיכרון והתאמה',
		lifeSkills: 'מיומנויות יום-יום',
		visual: 'תפיסה חזותית'
	},
	statuses: {
		available: 'זמין עכשיו'
	},
	games: {
		wordys: {
			title: "Wordy's",
			description: 'מסתכלים על תמונה ומקלידים את המילה'
		},
		readFaster: {
			title: 'האצת קריאה',
			description: 'מזהים מילים ומתרגלים קריאה מהירה'
		},
		sortCards: {
			title: 'מיון כרטיסים',
			description: 'ממיינים תמונות לפי הקבוצה המתאימה'
		},
		trainAddition: {
			title: 'רכבת החיבור',
			description: 'מחברים מספרים בעזרת קרונות הרכבת'
		},
		passcodePractice: {
			title: 'תרגול סיסמה',
			description: 'מתרגלים הקלדת קוד, צעד אחר צעד'
		},
		lotto: {
			title: 'לוטו וזיכרון',
			description: 'מוצאים זוגות ומשחקים במשחקי התאמה'
		},
		jigsawPuzzle: {
			title: 'פאזל תמונות',
			description: 'מחברים חלקים ומגלים את התמונה'
		},
		findLetter: {
			title: 'איפה האות?',
			description: 'מקשיבים לאות ומוצאים אותה בלוח'
		}
	}
} as const;

export type GameTextKey = keyof typeof language.games;
export type CategoryTextKey = keyof typeof language.categories;
export type StatusTextKey = keyof typeof language.statuses;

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
	previews: {
		apple: 'תפוח',
		appleLetters: ['ת', 'פ', 'ו', 'ח'],
		readingWords: ['בית', 'שלום', 'ילד'],
		letters: ['אָ', 'בַּ', 'גָּ', 'דָּ']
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

/**
 * מחרוזות UI של הלוטו — מקור יחיד לטקסטים (coding-conventions §1.2).
 * הערה: חלק מהמסכים הישנים עדיין מכילים מחרוזות קשיחות; מחרוזות חדשות נכנסות לכאן.
 */
export const language = {
	game: {
		/** כותרת המשחק — לפי מצב המשחק ושם סוג התוכן */
		title: (mode: 'lotto' | 'memory', providerName: string) =>
			mode === 'memory' ? `משחק זיכרון ${providerName}` : `משחק לוטו ${providerName}`,
		pairsLabel: 'זוגות:',
		roundLabel: 'סבב:',
		attemptsLabel: 'ניסיונות:',
		settingsLabel: 'הגדרות',
		winnerAlt: 'מנצח',
		winnerTitle: 'כל הכבוד!',
		winnerText: 'מצאת את כל הזוגות!',
		rewardButton: 'קבל הפתעה!',
		skipToNextRound: 'דלג והמשך לסבב הבא',
		nextRoundIn: 'הסבב הבא מתחיל בעוד:',
		skipNow: 'דלג והתחל מיד',
		playAgain: 'שחק שוב'
	},
	settingsPage: {
		title: 'הגדרות משחק',
		backToGame: 'חזרה למשחק',
		loading: 'טוען הגדרות...',
		initializationError: 'לא ניתן לטעון את ההגדרות. יש לנסות לרענן את הדף.'
	},
	settings: {
		gameMode: 'מצב משחק',
		lotto: 'לוטו',
		memory: 'זיכרון',
		memoryDescription: 'הכרטיסים מתחילים הפוכים. לחץ על כרטיס כדי להפוך אותו וגלה את הזוגות!',
		lottoDescription: 'כל הכרטיסים גלויים. מצא את הזוגות התואמים!',
		content: 'בחירת תוכן',
		contentType: 'סוג תוכן',
		contentSelections: 'בחירת פריטים',
		contentSettings: 'הגדרות תוכן',
		gameSettings: 'הגדרות משחק',
		pairCount: (count: number) => `מספר זוגות (${count})`,
		enableDeselect: 'אפשר ביטול בחירה (בלחיצה שנייה)',
		hideMatchedCards: 'הסתר כרטיסים שהותאמו',
		feedbackDuration: (seconds: number) => `משך תצוגת משוב (${seconds} שניות)`,
		feedbackHint: 'כמה זמן הכרטיסים נשארים גלויים אחרי לחיצה',
		gameFlow: 'מהלך משחק וחיזוקים',
		loopMode: 'מבנה המשחק',
		finite: 'מוגבל',
		infinite: 'אינסופי',
		rewardEvery: 'כל כמה סבבים יופעל חיזוק:',
		totalRounds: 'מספר סבבים למשחק:',
		autoNextRound: 'מעבר אוטומטי לסבב הבא (ללא פופאפ)',
		boosterEnabled: 'מערכת חיזוקים',
		enabled: 'פעיל',
		disabled: 'כבוי',
		autoBooster: 'פתח חיזוק אוטומטית בסיום',
		saveError: 'השמירה נכשלה. יש לנסות שוב.'
	},
	content: {
		providers: {
			letters: 'אותיות',
			shapes: 'צורות',
			reading: 'ציור של קריאה'
		},
		axes: {
			letters: 'בחירת אותיות',
			shapes: 'בחירת צורות',
			readingItems: 'בחירת אותיות'
		},
		selector: {
			selectAll: 'בחר הכל',
			clearAll: 'נקה הכל',
			reset: 'ברירת מחדל'
		},
		shapes: {
			colorModeTitle: 'מצב צבעים',
			colorModeRandom: 'רנדומלי',
			colorModeUniform: 'אחיד'
		}
	}
} as const;

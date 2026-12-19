/**
 * שירות טקסטים — ריכוז כל המחרוזות שמוצגות למשתמש
 */

export const language = {
  learning: {
    title: "מעקב למידה",
    adaptive: "תרגול חוזר אוטומטי",
    explanation: "בלוח מתאים תינתן קדימות לצירוף אחד שטעו בו, עד שתי הצלחות רצופות בניסיון הראשון. בלוחות של שאלה אחת התרגול משולב לסירוגין. התור מבוסס על כל התרגולים בפרופיל.",
    guide: "בחרו פרופיל נפרד לכל תלמיד. הדוח נשמר בדפדפן הזה בלבד ומציג עד 500 שאלות שנענו. השהו את המעקב לפני הדגמה.",
    start: "הפעלת מעקב", pause: "השהיית מעקב", active: "פעיל", off: "מושהה",
    empty: "עדיין אין תשובות להצגה. לאחר הפעלת המעקב חזרו למשחק ותרגלו כמה שאלות.",
    error: "חלק מהנתונים לא נשמרו או לא נטענו. בדקו את האחסון בדפדפן.",
    remove: "מחיקת ההיסטוריה", confirm: "למחוק את כל התרגולים בפרופיל הזה ולהפסיק את המעקב?",
    yes: "מחיקה והפסקה", cancel: "ביטול", all: "כל התרגולים",
    target: "יעד", first: "נכון מיד", corrected: "תוקן בהמשך", errors: "בחירה שגויה ראשונה",
    cards: "כרטיסים", voice: "הקראה אוטומטית", silent: "ללא הקראה אוטומטית",
    hint: "כדאי לחזור על", note: "היחס מציג הצלחות בניסיון הראשון מתוך השאלות שנענו. סיוע של איש צוות אינו נמדד.",
  },
  pageTitle: "איפה האות?",
  gameTitle: "איפה האות?",
  headerSubtitle: "הקשיבו וגעו באות הנכונה",
  listenAgainLabel: "השמע שוב",
  newGameLabel: "משחק חדש",
  settingsLabel: "הגדרות",
  scoreLabel: "נכון",
  /** תווית ה-ProgressWidget בצד הלוח */
  progressLabel: "לפרס",
  roundLabel: "סיבוב",
  promptPrefix: "איפה",
  promptSuffix: "?",
  congratsTitle: "כל הכבוד!",
  congratsBody: "מצאת את האות",
  startPrompt: "לחצו על כפתור ההשמעה כדי להתחיל",
  tryAgain: "נסו שוב",
  speakNotSupported: "הדפדפן אינו תומך בהקראה",

  initializationError: "לא ניתן לטעון את ההגדרות. נסו לרענן את הדף.",
  saveError: "השמירה נכשלה. נסו שוב.",
  resetSettingsLabel: "איפוס הגדרות המשחק בתחום הנבחר",
  resetSettings: "איפוס לברירות מחדל",
  seconds: (value: number) => `${value.toFixed(1)}s`,

  // === מסך הגדרות ===
  settingsPageTitle: "הגדרות מורה",
  backToGame: "חזרה למשחק",
  gameSettingsHeader: "הגדרות משחק",
  ttsSettingsHeader: "הגדרות הקראה (TTS)",
  boosterSettingsHeader: "הגדרות חיזוקים",

  // הגדרות משחק
  settingGridSize: "גודל לוח ברירת מחדל",
  settingVoiceEnabled: "הקראה קולית",
  settingVoiceEnabledHint: "מקריא את האות הנדרשת בקול",
  settingAutoSpeak: "הקראה אוטומטית בכל סיבוב",
  settingAutoSpeakHint: "משמיע את האות אוטומטית כשמתחיל סיבוב חדש",
  settingBoosterEnabled: "חיזוקים מופעלים",
  settingBoosterEnabledHint: "אחרי N הצלחות, מציג סרטון/אנימציית פרס",
  settingAvoidSimilar: "הימנע מאותיות דומות באותו לוח",
  settingAvoidSimilarHint:
    "לא יוצגו יחד אותיות שנשמעות או נראות דומות (למשל ס/שׂ, ב רפה/ו)",
  settingCooldown: "משך עונש בטעות (שניות)",
  settingCooldownHint:
    "אחרי לחיצה שגויה, הלוח ננעל למשך הזמן הזה כדי למנוע ניחוש",
  settingQuestionsPerBoard: "שאלות בכל לוח",
  settingQuestionsPerBoardHint:
    "0 = לשאול על כל הכרטיסים בלוח. אחרת — מספר השאלות לפני שהלוח מתחלף.",
  settingBoardsPerSet: "לוחות בסבב",
  settingBoardsPerSetHint: "כמה לוחות התלמיד מסיים לפני שהוא מקבל פרס.",
  settingsSummary: "סך השאלות לפרס",
  /** ערך הסליידר "שאלות בכל לוח" כשהוא 0 — כל הכרטיסים; `{n}` = מספר התאים */
  allCellsLabel: "הכל ({n})",
  loadingLabel: "טוען…",

  // בחירת אותיות
  letterSelectionHeader: "אותיות להצגה",
  letterSelectionHint: "אילו אותיות יופיעו בלוח",
  selectAllLabel: "סמן הכל",
  clearAllLabel: "נקה הכל",
  resetToDefaultLabel: "ברירת מחדל",

  // === בחירת ניקוד ===
  vowelSelectionHeader: "ניקוד להצגה",
  vowelSelectionHint: "אילו סוגי ניקוד יופיעו בלוח",
  // שמות הניקודים והאותיות — בתוכן המשותף "אותיות וניקוד" בקיט
  // (learn-booster-kit/content/hebrew-letters → hebrewLettersLanguage)

  // הגדרות TTS
  ttsProviderLabel: "ספק הקראה",
  ttsVoiceLabel: "קול",
  ttsModelLabel: "מודל",
  ttsTestLabel: "בדוק קול",
  ttsTestText: "שָׁלוֹם, זוֹ דֻגְמָה לַקּוֹל",
  ttsLoadingVoices: "טוען קולות…",

  // הגדרות חיזוקים — חלקן מנוהלות ע"י booster-kit
  boosterDisabledNote: "כדי להגדיר חיזוקים, יש להפעיל אותם.",

  // === Cooldown Overlay — מציג ספירה לאחור בזמן עונש על טעות ===
  cooldownTitle: "טעות",
  cooldownHint: "המתן רגע ונסה שוב",

  // === מסך פתיחה ===
  startScreenSubtitle: "משחק זיהוי אותיות בעברית",
  startButtonLabel: "להתחלת המשחק",
  startScreenTip: "הקשיבו ולחצו על האות הנכונה",
  /** האות הדקורטיבית (aria-hidden) במסך הפתיחה */
  startScreenHeroLetter: "בַּ",
} as const;

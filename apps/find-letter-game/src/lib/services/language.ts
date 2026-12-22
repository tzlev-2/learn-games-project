/**
 * שירות טקסטים — ריכוז כל המחרוזות שמוצגות למשתמש
 */

export const language = {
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

export const assessmentText = {
  title: 'הערכת פתיחה בקריאה', open: 'כניסה להערכה', intro: 'מפגש קצר עם תמונות, אותיות ומילים. אפשר לעצור בכל שלב ולהמשיך באותו דפדפן.',
  local: 'הנתונים נשמרים בדפדפן הזה בלבד. להפעלה יש לבחור פרופיל ולהפעיל את המעקב של ההערכה.',
  start: 'התחלת הערכה', again: 'הערכה חדשה', resume: 'ממשיכים', home: 'חזרה', saveError: 'לא ניתן לשמור את ההערכה. ייתכן שהמפגש השתנה בלשונית אחרת. יש לטעון מחדש ולבדוק את המעקב.',
  loading: 'טוען את ההערכה…', pause: 'הפסקה', paused: 'נחים קצת', finish: 'סיום מוקדם', done: 'תודה על ההשתתפות!', teacher: 'למורה',
  speak: 'השמעה חוזרת', skip: 'ללא תשובה', help: 'ניתנה עזרה', manual: 'המורה מקריא', show: 'הצגת ההוראה למורה', hide: 'הסתרת ההוראה',
  audioError: 'אין הקראה זמינה. אפשר לעבור להקראת מורה.', preview: 'לפני המפגש כדאי לבדוק שהקול העברי מבטא את הניקוד נכון. במקרה של ספק בחרו בהקראת מורה.',
  sample: 'בדיקת קול', example: 'מָ, מִ, מוּ', option: 'אפשרות', listen: 'השמעה', choose: 'בחירה', next: 'לשאלה הבאה',
  audioTask: 'הקשיבו לאפשרויות ובחרו מה כתוב', breakHint: 'אפשר להמשיך כשמוכנים, או לסיים ולחזור למורה.',
  stages: {orientation:'הבנת ההוראה ובחירת תמונה',letters:'זיהוי אותיות לפי שם',vowels:'התאמת צליל לצירוף מנוקד',words:'התאמת מילה לתמונה',decoding:'התאמת רצף כתוב לצליל'} as Record<string,string>,
  reasons: {probe:'פתיחה',confirm:'בדיקה נוספת',advance:'מעבר למיומנות הבאה',simplify:'צמצום אפשרויות'},
  headings: ['מיומנות','הצלחה עצמאית','עם עזרה','ללא תשובה','הצלחה עצמאית בלוח מצומצם'],
  note: 'הצלחה עצמאית נספרת מתוך התשובות שניתנו בלי עזרה בלוח הרגיל. בלוח המצומצם מוצגות הצלחות עצמאיות מתוך כל הניסיונות. מדגם קצר אינו קובע שליטה.',
  suggest: 'כדאי לבדוק בהמשך את המיומנות הבאה', more: 'כדאי לבדוק העברה לפריטים חדשים ולמשפט קצר.', incomplete: 'אין מספיק נתונים לשחזור המפגש.',
  helpCount: 'עם עזרה', answers: 'משימות', seconds:'שניות', correct:'נכון', wrong:'שגוי', repeats:'השמעות חוזרות', selected:'נבחר', target:'יעד',
  status: {complete:'המסלול הושלם',check:'נדרשת בדיקה נוספת',teacher:'המפגש הסתיים מוקדם',noResponse:'המפגש נעצר לאחר רצף ללא תגובה'},
  active:'המפגש טרם הושלם', saved:'התשובה נשמרה', retry:'לנסות שוב', remind:'אפשר לבקש הפסקה או לשמוע שוב'
};

export const teacherText = {
  manage: "חיבור למורה",
  reporting: "דיווח למורה במשחק הרגיל",
  separate: "המעקב המקומי והערכת הפתיחה נשארים בפרופיל במכשיר. הם אינם נשלחים למורה.",
  shared: "הצימוד משותף למשחק הזה ול־Wordys באותו דפדפן. בכל משחק בוחרים בנפרד אם לשלוח דיווחים.",
  start: "במחשב המורה פותחים את כרטיס התלמיד ובוחרים \"מכשירים\". בטאבלט יוצרים קוד ומזינים אותו במחשב.",
  pairing: "יצירת קוד צימוד",
  complete: "אחרי אישור הקוד במחשב יש להשלים את הצימוד כאן בתוך חמש דקות מיצירת הקוד.",
  valid: "בתוקף עד",
  claim: "בדיקת אישור",
  cancel: "ביטול",
  close: "סיום ניהול",
  linked: "הצימוד של",
  profile: "פרופיל במכשיר",
  missingProfile: "יש לבחור פרופיל מקומי כדי להפעיל דיווח.",
  untilRevoked: "הצימוד בתוקף עד לביטולו.",
  track: 'שמירת תרגול ב"איפה האות?" ושליחה למורה',
  notice: "יש לבדוק שהכינוי והפרופיל שייכים לתלמיד הנכון. מהמשחק הבא יישמרו הבחירות, הלוח וזמני התגובה, גם ללא רשת. בכיבוי המעקב דיווחים ממתינים יישמרו עד להפעלה חוזרת.",
  otherProfile: "המעקב שויך לפרופיל אחר. בדקו את הכינוי לפני הפעלה בפרופיל הנוכחי.",
  refresh: "בדיקה וסנכרון",
  disconnect: "ניתוק מהמורה",
  warning: "הניתוק ימחק בשני המשחקים את הצימוד, התרגולים שהורדו ודיווחים שטרם נמסרו. לביטול ההרשאה בשרת הסירו את המכשיר גם במחשב המורה.",
  confirm: "אישור ניתוק",
  off: "הדיווח למורה כבוי",
  active: "הדיווח למורה פעיל",
  waiting: "דיווחים ממתינים",
  saved: "אין דיווחים ממתינים",
  writing: "שומר במכשיר…",
  checking: "בודק חיבור…",
  offline: "אין חיבור לשרת",
  delivery: {
    idle: "",
    sending: "מסנכרן עם המורה…",
    offline: "טרם התקבל אישור מסירה. הדיווחים נשמרו לניסיון חוזר.",
    failed: "הדיווחים לא נמסרו. אפשר לנסות לסנכרן שוב.",
    gap: "חסר אירוע ברצף. הדיווחים ממתינים לבדיקה.",
    conflict: "נמצאה סתירה ברצף. הדיווחים ממתינים לבדיקה.",
  },
  error: {
    pair: "הצימוד לא הושלם. בדקו את החיבור ונסו שוב.",
    waiting: "עדיין ממתינים לאישור במחשב המורה.",
    expired: "פג התוקף. יש ליצור קוד חדש.",
    revoked: "ההרשאה בוטלה. המעקב הופסק והמידע המצומד הוסר מהמכשיר.",
    storage: "תקלה באחסון המכשיר. ייתכן שחלק מהתרגול לא נשמר.",
  },
} as const;

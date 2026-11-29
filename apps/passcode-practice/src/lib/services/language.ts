/**
 * שירות טקסטים — ריכוז המחרוזות שמוצגות למשתמש (ומוקראות ב-TTS).
 * קוד שעבר מיגרציה לקומפוננטות הקיט לוקח את הטקסטים מכאן.
 */

export const language = {
  pageTitle: "תרגול סיסמה",

  // === Header ===
  homeLabel: "חזרה לתפריט",
  settingsLabel: "הגדרות",
  successCountLabel: "הצלחות:",

  // === משחק ===
  progressLabel: "לפרס",
  cooldownSecondsLabel: "שניות",
  deleteDigit: "מחק ספרה אחרונה",
  keypad: "לוח ספרות",
  enteredDigits: (count: number, total: number) =>
    `הסיסמה: ${count} מתוך ${total} ספרות הוכנסו`,
  feedback: {
    correct: "נכון!",
    praise: "כל הכבוד!",
    wrong: "לא נכון",
    retry: "נסה שוב!",
  },
  hint: {
    passcode: "הסיסמה לתרגול",
    passcodeLabel: "רמז: הסיסמה לתרגול",
    label: "רמז",
    show: "הצג רמז",
    nextHint: "רמז נוסף בעוד",
    remaining: (seconds: number) => `${seconds} שניות`,
  },

  // === הקראה (TTS) ===
  ttsSuccess: "כל הכבוד! הסיסמה נכונה!",
  ttsWrong: "לא נכון, נסה שוב",

  // === מסך הגדרות ===
  settingsPageTitle: "הגדרות - תרגול סיסמה",
  settingsHeading: "הגדרות",
  backLabel: "חזרה",
  settingsLoading: "טוען הגדרות...",
  initializationError: "טעינת ההגדרות נכשלה. יש לרענן את הדף ולנסות שוב.",
  gameSettings: {
    passcode: "הסיסמה לתרגול",
    passcodeDescription: "הזן את קוד הגישה של האייפד (ספרות בלבד)",
    hidePasscode: "הסתר סיסמה",
    showPasscode: "הצג סיסמה",
    invalidPasscode: "הסיסמה חייבת להכיל ספרה אחת לפחות וספרות בלבד",
    passcodeLength: (length: number) => `אורך הסיסמה: ${length} ספרות`,
    showHint: "הצג רמז מעל הלוח",
    hintOnRequest: "הרמז יוצג לפי בקשה",
    voiceGroup: "הקראה",
    showHintDescription: "תצוגת הסיסמה לתרגול ראשוני עם הדגמה",
    voiceEnabled: "הקראת משוב",
    voiceDescription: 'הקראת "כל הכבוד" / "נסה שוב" בקול',
    speakDigits: "קריאת ספרות",
    speakDigitsDescription: "קריאת כל ספרה בעת לחיצה",
    boosterEnabled: "הפעלת חיזוקים",
    boosterDescription: "חיזוק לאחר הצלחה",
    cooldown: "זמן המתנה בטעות",
    cooldownDescription: "משך חסימת לוח הספרות לאחר טעות",
    hintVisible: "זמן הצגת רמז",
    hintVisibleDescription: "משך הצגת הסיסמה בשניות",
    hintCooldown: "המתנה בין רמזים",
    hintCooldownDescription: "שניות עד שאפשר לבקש רמז נוסף",
    seconds: (seconds: number) => `${seconds} שניות`,
    saveError: "שמירת הגדרות המשחק נכשלה. יש לבדוק את הערך ולנסות שוב.",
    reset: "איפוס הגדרות המשחק",
    resetLabel: "איפוס הגדרות המשחק לברירת המחדל בתחום הנבחר",
  },
} as const;

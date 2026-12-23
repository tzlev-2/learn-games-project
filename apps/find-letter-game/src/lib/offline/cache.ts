/** מטמוני קבצים ציבוריים בלבד. הגרסה חלה על הקוד ועל הקלטות התואמות לו. */
export function gameCaches(base: string, version: string) {
  const prefix = `find-letter-game:v1:${base}:`;
  return { prefix, shell: prefix + "shell:" + version, audio: prefix + "audio:" + version };
}

const serverBases = ["/find-letter", "/games/find-letter"];

/** שרת התרגול ופתיחה בלי רשת זמינים בסביבת הניסוי ובאתר המשחקים. בשאר הבניות אין עובד רשום. */
export const offlineBase = (base: string) => serverBases.includes(base);

/** רק מסכי המשחק. אין לשמור ניווט או תוצאת API לפי כתובת שהתקבלה מהמשתמש. */
export function isGameRoute(base: string, path: string) {
  const home = base + "/";
  return (
    path.startsWith(home) && /^(?:(?:settings|play|assessment)\/?)?$/.test(path.slice(home.length))
  );
}

/** המסך הראשי של לוח התקשורת, בפריסת ה-preview שלו. */
export const DEFAULT_BOARD_URL = "https://preview.aac-board.tzlev.ovh/";

/**
 * הכתובת שתיפתח בפועל: הלוח של התלמיד, או המסך הראשי כשלא הוגדר לוח.
 * ברירת המחדל אינה נכתבת לפרופיל, ולכן שינוי שלה חל גם על פרופילים קיימים.
 */
export function resolveBoardUrl(boardUrl: string): string {
  return boardUrl.trim() || DEFAULT_BOARD_URL;
}

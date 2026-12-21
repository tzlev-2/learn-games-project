# יומן גרסאות האחסון המקומי של Wordys

## 2026-12-21 13:42

### קריאה בטוחה של מקורות ישנים ושמירה בגרסה מפורשת

בסיס הפתיחה והפיתוח היה `5dd04bc4d4c70d9bd87282da4f30f2f5614fc72f`. נתוני התוכן המקומיים משותפים לדפדפן. אין מסיקים מהם בעלות של פרופיל, אין שולחים אותם לשרת ואין מצרפים היסטוריה לארכיון התוכן.

[הסכמות לפי תחום](../../src/lib/migrations/schemas/) נשארות קבועות. [קוראי התוכן](../../src/lib/migrations/readers.ts) ו[מסלול ההגדרות](../../src/lib/migrations/settings-history.ts) מקבלים `unknown`. [readDocument](../../src/lib/migrations/document.ts) מרכז את הזיהוי, בדיקת גרסת המקור ואימות היעד של כל צעד. בשילוב מנגנון הנתונים המשותף נקודת ההחלפה היא הקובץ הזה מול `learning-core/document`. צריך לבדוק בו גם תמיכה במערכי מורשת וב־`Blob`. לגרסה חדשה מוסיפים סכמה וצעד אחד מהגרסה שקדמה לה. כשל זיהוי, מסלול חסר וגרסה עתידית עוצרים את הקריאה. אין שדרוג המוני בפתיחת היישום.

| מקור ומבנה | קריאה ומעבר | בדיקה |
| --- | --- | --- |
| `localStorage.wordys_words` הישן, מערך כרטיסים עם `id`, `word`, `imageUrl` | `readOldWords` מופעל רק בהיעדר `wordys_shelves`. לפי מבנה הייבוא ההיסטורי מ־`0c6ca95` נבנים מדף וקופסה עם מזהים קבועים. שדות הכרטיס נשמרים. אין פנייה לכתובות הישנות. המקור נשאר במקום גם אחרי עריכת המדפים | `readers.spec.ts`, `content-storage.svelte.test.ts` |
| `wordys_shelves`, מערך היסטורי של מדפים | `readShelves` ואז `decodeShelves`. בכתיבה מתקבל `{schemaVersion:1,shelves}`. גרסה זו מנהלת גם קופסאות, כרטיסים, צבעים, מטא־נתונים והפניות כריכה. תיקון כריכות יתומות בתצוגה נעשה בעותק. `revision` בזיכרון וערך המקור המדויק מגינים מפני עריכה על בסיס ישן | `content-model.spec.ts`, `persistence.spec.ts`, `card-editor.spec.ts` |
| `wordys_selection_*` לכל קופסה | `readSelection` משדרג מערך מחרוזות ל־`{schemaVersion:1,ids}`. מפתח חסר בוחר הכול ומערך ריק שומר בחירה ריקה. ארכיון משמר סדר, כפילויות ובחירות שנותרו אחרי מחיקה. `saveSelection` מאמת גם את המקור לפני החלפה | `content-storage.svelte.test.ts`, `content-transfer.test.ts`, `e2e/content-boundaries.test.ts` |
| מסד התמונות `wordys-game-images`, חנות `cards` | [createImageStorage](../../src/lib/content/image-storage.ts) משמש גם את הארכיון. גרסה פיזית 1 יוצרת חנות במעבר 0 אל 1 בלבד, עם `keyPath=id` וללא מיספור אוטומטי. פתיחה חוזרת מאמתת את המבנה. גרסה פיזית חדשה יותר נחסמת. `readImage` משדרג רשומת `{id,blob,savedAt}` לגרסת מסמך 1, שומר זמן ובתים ומאמת מטא־נתונים. כתיבה ומחיקה בודקות גם את כל רשומות המקור באותה עסקה. פענוח חזותי של התמונה נשאר באחריות `decodeImage` | `image-storage.spec.ts`, `image-validation.svelte.spec.ts`, `content-storage.svelte.test.ts` |
| קובצי ייצוא וגיבוי `wordys-content*.json` | `readArchive` ו־`validateContentArchive` שומרים את פורמט 1 שפורסם. `exportedAt`, המדפים, מפת הבחירות ותמונות עם `base64`, סוג וזמן כפופים לגרסת הקובץ. [שירות ההעברה](../../src/lib/services/content-transfer-service.ts) בודק גם התאמה למשחק לפני החלפה, למשל דוחה מילה ריקה. לאחר אישור וגיבוי הוא כותב מסמכים מקומיים בגרסתם הנוכחית. `ContentTransfer.svelte` טוען מחדש גם את בסיס העריכה | `content-transfer.test.ts`, `content-storage.svelte.test.ts` |
| `wordys-settings` הישן | `readSettings` מזהה הגדרות לפי שדות מוכרים, כולל `showWord`, גרסה 0 והכינוי ההיסטורי `version:1`. גרסאות 1 עד 4 מקודמות בצעדים ל־5. בהיעדר בחירת תצוגה מפורשת ממירים את `showWord`. רק בהגדרות עבר חלקיות משלימים את ברירות המחדל הקיימות. ערך שגוי חוסם המרה. `wordsPerBooster` נשמר כמידע היסטורי. המחיקה של המפתח הישן מותנית בשמירת היעד בקיט | `settings-schema.spec.ts`, `settings.test.ts`, `settings-persistence.spec.ts` |
| `learn-booster-profiles:v1` וקודמו `gingim-booster-profiles:v1` | [createWordysSettings](../../src/lib/stores/settings-storage.ts) בודק את מקורות Wordys לפני האתחול הכותב של הקיט. בודקים את המעטפת הכללית ואת ההגדרות בכל פרופיל, גם לא פעיל. גרסה 5 של המשחק נשמרת בתוך מעטפת הפרופילים 3, בהגדרות הכלליות ובדריסות חלקיות. כשל חוסם גם שמירה ואיפוס ומגיע למסך ההגדרות דרך `initializeBooster` | `settings.test.ts`, `settings-persistence.spec.ts`, `content-storage.svelte.test.ts` |
| [מניפסט הנכסים](../../src/lib/data/available-assets.json) | `decodeManifest` ו־`readManifest` מזהים את המבנה הישן ומחזירים גרסה 1. הרשימות והנתיבים כפופים לגרסה זו. `defaultShelves` הוא קבוע קוד שעובר אימות כמדפים. `sounds.json` הוא פלט סקריפט בנייה שאינו נקרא כאחסון משתמש | `content-model.spec.ts`, `readers.spec.ts`, `assets.spec.ts` |

### בעלות ומגבלות

- הקיט מנהל את קובצי ייבוא הפרופילים, הסבת מעטפת הפרופילים מ־1 דרך 2 ל־3, הגדרות המחזק עד 4 ומפתחות `gingim-booster-config` ו־`learn-booster-config`. מנגנון הקיט המשותף לא שונה. שמירת גרסת משחק ישנה תקינה יכולה להפעיל גיבוי מקור של הקיט. גיבויים היסטוריים כגון `wordys_shelves_backup`, `wordys-settings:backup:v5` ו־`wordys-settings:invalid-backup` הם עותקי מקור שנשארים ללא שינוי.
- `stores/learning.ts` משתמש ב־`learning-kit` עם מזהה הפרופיל. המפתח הוא קידוד JSON של `['learning-v1','wordys-game','spelling',profileId]` בחנות `keyval` של `idb-keyval`. `accessHistory` ו־`migrateHistory` מנהלים שאלות, אירועים והעדפות מעקב בגרסאות 1 עד 4. גרסת המעריך, סדר אירוע וגרסת התוכן המוצג נפרדים מגרסת המסמך. התור, הצימוד והמטמון המסונכרן מטופלים במסלול החיבור למשחק.
- אין עסקה משותפת של הדפדפן בין `localStorage` ל־`IndexedDB`. כשל כתיבה מזוהה מפעיל שחזור, וקריסת תהליך בין המאגרים עדיין אפשרית. כדאי לסגור לשוניות של לקוח ישן לפני עריכה ולהוריד גיבוי לפני החלפה. ייצוא מארז תקין אינו הוכחה לשמירת ההורדה בדיסק.

### אימות מקומי

מתוך `apps/wordys-game` אחרי התקנת תלויות נעולות משורש הפרויקט.

- `bun run check` עבר בבסיס ואחרי השינוי ללא שגיאות ואזהרות. גם ESLint בקבצים שנערכו ו־`svelte-autofixer` על רכיב ההעברה וחנות ההגדרות עברו.
- `bun run test:unit --run --maxWorkers=1` עבר עם 200 בדיקות ב־25 קבצים. מתוכן 16 בדיקות אחסון פעלו ב־Chromium מבודד מול מאגרי הדפדפן האמיתיים. המכונה סיפקה את Chromium בגרסת Playwright 1248 במקום 1208. נעשה שימוש בקישור זמני תחת `PLAYWRIGHT_BROWSERS_PATH` ובספריות ריצה מקומיות דרך `LD_LIBRARY_PATH`.
- הריצה המוקדמת עם שני עובדים נקטעה אחרי כשלים בבדיקות ניווט. שלוש בדיקות הניווט עברו לבדן וגם בריצה הסופית הטורית. לא הופעלו שירותי ענן, פריסה או תרחישי צימוד. תרחישי Playwright מקצה לקצה נפרדים מבדיקות הדפדפן של Vitest.

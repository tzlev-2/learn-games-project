# יומן פיתוח — איפה האות?

## 2026-12-23 15:19 IST

### חיבור למורה רק בהגדרות

הכפתור "חיבור למורה" הוסר ממסך הפתיחה, כי מסך התלמיד אינו מקום לניהול. [חלון החיבור](../src/routes/settings/_components/TeacherPanel.svelte) נפתח מההגדרות בלחיצה אחת, בלי שער נוסף, כי הכניסה להגדרות כבר נעולה. חיווי המסירה בזמן משחק לא השתנה.

עברו 72 בדיקות יחידה, בדיקת הטיפוסים ובדיקות הדפדפן `letters.ts` ו־`portal.ts`. הן בודקות גם שהכפתור אינו קיים במסך הפתיחה.

## 2026-12-22 08:25 IST

### חיבור המשחק הרגיל למורה

[מדריך הפעלה](teacher.md) כולל יצירת קוד משער הצוות, אישור במחשב, בחירת דיווח לפרופיל וניהול צימוד משותף עם Wordys. [חלון הצוות](../src/routes/_components/TeacherPanel.svelte) זמין במסך הפתיחה ובהגדרות בבניית הניסוי. הדיווח לוכד את ההסכמה בתחילת המשחק. מזהה הפרופיל המקומי נשאר בדפדפן. הבחירה המקומית והערכת הפתיחה נשארות עצמאיות.

נבדקו 71 בדיקות יחידה, טיפוסים, בנייה ופתיחה קרה עם שמע ב־Chromium ללא שרת. בדיקת ההכנה בודקת את ממשק ההגדרות בבניית הניסוי עצמה. הוסר רישום מטרות בלוג הדפדפן.

## 2026-12-22 08:18 IST

### פתיחה קרה ושמע בתרגול הרגיל

בניית הניסוי עם `LG_CF_TEST=1` מפיקה אתר סטטי ב־`/find-letter/`. [רכיב הצוות](../src/lib/components/OfflinePanel.svelte) בודק את קובצי הבנייה ואת השמע של הבחירה הפעילה ומאפשר להכין את החסר. הוא מציג בנפרד הקלטה שחסרה במכשיר וצירוף שאין לו הקלטה במאגר. [מדריך העבודה בלי רשת](offline.md) מפרט איך להכין את המשחק, מה נכלל בבדיקה ואיך להריץ אותה שוב.

ב־Chromium מבודד נבדקו הפעלה מחדש לאחר סגירת השרת, הקראה חוזרת, צלילי טעות והצלחה, שינוי בחירה ותיקון הורדה שנכשלה, הקלטה פגומה וסמל חסר. בבדיקת הרכיב הוא שולב בזיכרון בשדות ההגדרות. בניית הניסוי הרגילה נבדקה בנפרד עם לוח ברירת המחדל. גם בניות השורש ו־`LG_BUILD` עברו, כולל בדיקת ארבעת המסכים והקידומת בכל אחת. `bun run check` ו־64 בדיקות יחידה עברו. לא בוצעה בדיקה במכשיר תלמיד.

## 2026-12-22 08:12 IST

### דיווח ניסיונות במשחק הרגיל

בכל `resetGame` הטרקר מקבל פעם אחת את יעד הדיווח שהמעטפת מספקת דרך `setTeacherCapture`. כל בחירה שהמשחק מקבל יוצרת אירוע `question.attempt` בזמן הלחיצה, גם אם זו טעות שלא תוקנה. התיקון שומר על מזהה השאלה ועל סדר האפשרויות. זמן התגובה מצטבר מתחילת השאלה וכולל את ההשהיה בין ניסיונות. `voice` מתאר את הגדרת ההקראה האוטומטית. אין מדידה של השמעה בפועל.

הדיווח למורה כולל את מידות הרשת ואת מזהי הכרטיסים שהוצגו בפועל, גם בלוח חלקי. המעקב המקומי ממשיך לפי בחירת הפרופיל ובמפתח הקיים. המשחק אינו מעביר היסטוריה קודמת. החלפת פרופיל עוצרת את הדיווח מהמפגש הישן גם אם חוזרים לאותו פרופיל. איפוס מבטל טיימרים קודמים ומונע מסיום חיזוק ישן להחליף את הלוח החדש.

בדיקות המשחק והקיט כיסו בחירות מהירות, החלפת פרופיל, כשל אחסון, משחק ללא פרופיל ולוח של 16 כרטיסים. בדפדפן מבודד נבדקו טעות, תיקון והצלחה בשאלה הבאה מול יעד בדיקה, התאמה לכרטיסים שעל המסך ושימור מזהים ב־`IndexedDB` אחרי רענון. בדיקת הצימוד והמסירה לשרת שייכת לשילוב המעטפת.

## 2026-12-20 17:23 IST

### הערכת פתיחה בקריאה

בהגדרות בוחרים את הפרופיל הפעיל. בכרטיס "הערכת פתיחה בקריאה" פותחים את "מעקב למידה", מפעילים את המעקב ובוחרים "כניסה להערכה". בודקים את הקול במכשיר. אם הניקוד אינו נהגה בבירור, מסמנים "המורה מקריא". במהלך המשימה פותחים את שער "למורה" להצגת ההוראה כשהתלמיד אינו רואה את המסך. מסתירים אותה לפני המענה. אפשר לסמן עזרה, לתעד היעדר תשובה או לסיים מוקדם. הפסקה וחזרה פועלות גם לאחר רענון באותו דפדפן. הדוח זמין בכרטיס המורה לפי מפגש.

המסלול בודק בחירת תמונה משמיעה, שמות אותיות, התאמת צליל לצירוף מנוקד, התאמת מילה לתמונה ובחירת צליל לרצף כתוב. בכל שלב שלושה מיקומי יעד שונים. שתי הצלחות עצמאיות מאפשרות מעבר. אחרת ניתנות עוד שתי משימות בשתי אפשרויות וההערכה מסתיימת. שני סימוני היעדר תשובה ברצף מובילים להפסקה ושלושה לסיום. ההמתנה עצמה אינה נרשמת כטעות. התגובה נמדדת מתחילת הצגת המשימה או מחידושה, כולל זמן ההקראה. התרגול הרגיל נשאר נפרד.

הספים נועדו לבחור משימה הבאה. זהו מדגם קצר עם פריטים קבועים שעלולים להיות מוכרים בהערכה חוזרת. יש לבדוק הגיית ניקוד ומובנות הסמלים במכשיר היעד לפני שימוש עם תלמיד.

## 2026-12-20 11:59 IST

### שילוב ערכת הלמידה המשותפת

מסך המורה והאחסון עברו ל־`learning-kit`. המתאם המקומי מספק את הפרופיל וממשיך לקרוא ולכתוב במפתח הקיים. המשחק ממשיך לבחור יעד לפי תור החזרה. נבדקו טעות ותיקון ואחריהם שתי הצלחות ראשונות בתרגולים נפרדים.

## 2026-12-19 13:50 IST

### תרגול חוזר אוטומטי בהגדרות המורה

לאחר הפעלת המעקב אפשר לסמן "תרגול חוזר אוטומטי". בלוח מתאים המשחק מתעדף צירוף אחד שממתין לחזרה מתוך התוכן שנבחר. בלוחות של שאלה אחת משאירים כל לוח שני לבחירה רגילה. המשחק מערבב את מיקום הכרטיסים ומכבד את מגבלת הדמיון. אם לא ניתן לשלב את הצירוף, ממשיכים בתרגול הרגיל.

בחירה ראשונה שגויה מכניסה את הצירוף לתור. שתי הצלחות רצופות בניסיון הראשון באותו גודל לוח ובאותו מצב הקראה אוטומטית מסירות אותו. זהו כלל תרגול בלבד. הסיכום עדיין מציג את הטעויות ההיסטוריות. החישוב מבוסס על 500 השאלות האחרונות. בהיעדר נתונים זמינים הלוח הראשון עשוי להיבחר ללא תעדוף.

החישוב הטהור עבר לחבילה `learning-core`. מתאם `learning.svelte.ts` אחראי לזהות הפרופיל, לשעון, למזהים ולאחסון המקומי. בדפדפן מבודד נבדקה טעות ואחריה שתי הצלחות בתרגולים נפרדים, עד להסרת הצירוף מתור החזרה.

## 2026-12-19 01:41 IST — מעקב מקומי אחר זיהוי אותיות וצירופים מנוקדים

בהגדרות המורה פותחים את "מעקב למידה" ומפעילים במפורש בפרופיל אישי. כל התחלת משחק או איפוס פותחים תרגול חדש. בהדגמה משהים את המעקב. הדוח מציג את 500 השאלות האחרונות שקיבלו תגובה בפרופיל ובדפדפן הנוכחיים, יחד או לפי תרגול. מחיקה עם אישור מסירה את ההיסטוריה של הפרופיל ומשהה את המעקב.

רק בחירה שהמשחק קיבל נשמרת. כל ניסיון נוסף מעדכן את אותה שאלה, גם אם הפעילות הופסקה לפני התיקון. הדוח מפריד בין ניקודים, מספר הכרטיסים ומצב ההקראה האוטומטית. ההמלצה לחזרה כוללת כל צירוף שהייתה בו טעות בבחירה הראשונה. המדידה אינה מעידה על קריאה בקול או על עצמאות. אין סנכרון או העברה בייצוא הגדרות. לפני הסרת פרופיל יש למחוק את ההיסטוריה שלו בנפרד.

בדיקות יחידה מכסות תיקון, ניקוד, תנאי לוח, השהיה ומגבלת היסטוריה. בדפדפן מבודד נבדקו טעינה מחדש, הפרדת פרופילים, הדגמה ומחיקה.

## 2026-12-03 13:53 IST — קריאת לוח התלמיד מהפרופיל המשותף

המאתחל חזר ל-`boosterService.init()` ללא gameId. כתובת board מגיעה מהגדרות המחזק של התלמיד המשותפות לכל המשחקים באותו origin, ללא מסמך נלווה למשחק או ברירת מחדל מקומית. מסך המורה דרך הקיט שומר boardUrl בפרופיל הפעיל ללא תלות במתג ההיקף של הגדרות המשחק; לוח חסר מציג הודעה ומדולג בשקט. check ובניות root/LG ובדיקות היחידה עברו שוב במטריצה הטורית33/33 לאחר תיקון חיווי autosave; הקיט673 pass. אין שינוי בתוכן, במכונת המשחק או בעיצוב התלמיד. פרטי מיגרציית v4, Fully והחסם לחזרה מטאב ביומן השורש ובדוח המשימה. אין פריסה לייצור או קידום main.

## 2026-12-03 12:53 IST — מחזק לוח תקשורת ובדיקת הטמעה

מאתחל המחזק קורא כעת boosterService.init("find-letter-game") כדי לנתב מחזק board לכתובת הלוח האפקטיבית של המשחק והפרופיל. שאר קוד המשחק, התוכן והעיצוב לא השתנו. מסך ההגדרות מקבל דרך הקיט את שדה הלוח, scope והודעות בדיקת ההטמעה; אין קריאה לפורטל בבנייה העצמאית. expectReady כבוי כברירת מחדל. check, root/LG builds ו-56 בדיקות יחידה עברו במטריצה הטורית; הקיט667 pass. פרטי המיגרציה, native והחסם לחזרה מטאב ב-Fully ביומן השורש. נפרסת אינטגרציה בלבד; FF ל-dev ממתין לקבלה הסופית, main/ייצור לא משתנים.

## 2026-12-01 07:56 IST — אימות הקלטת CDN באינטגרציה (S10.1)

בניות root ו-LG ללא קובץ env עברו; נפרס lg-find-letter/main כ־1767c9e8 בלבד. המאמת העצמאי עבר check ושלוש בדיקות TTS, ולחץ על "השמע שוב" באינטגרציה: Ka.mp3 מה-CDN חזר200, ניגון HTMLAudio אמיתי התקדם ל־0.118609s מתוך0.64s, ללא WebSpeech וללא שגיאת מדיה. צילום המשחק נצפה; אין טענת שמיעה ברמקול. ניסיונות harness קודמים נשמרו: מדידת play ראשונה לפני התקדמות הזמן ומחיקת IndexedDB חסומה; הריצה הסופית מנקה את store בעסקה ומודדת ניגון. הקוד נותר זהה למועמד הבנייה; שני יומני הפיתוח עודכנו אחרי QA. אימות התאמת הקומיט יתועד בתוצר המשימה לפני מיזוג לאינטגרציה.

## 2026-12-01 07:40 IST — כתובת ברירת מחדל להקלטות ללא קובץ סביבה (S10.1)

`getStaticBaseUrl` ב־`src/lib/utils/tts.ts` מחזיר כעת `https://static.tzlev.ovh` כאשר `VITE_STATIC_BASE_URL` חסר או ריק. לפני התיקון הוחזרה מחרוזת ריקה, ושליפת הקלטה שלא הייתה במטמון נכשלה לפני הפנייה לרשת ועברה ל־WebSpeech. כתובת חלופית ממשתנה הסביבה ממשיכה לקבל עדיפות. לא שונו המיפוי, המטמון, הגדרות ההקראה או מסך המשחק.

נוספה `src/lib/utils/tts.test.ts`: בדיקה דרך ה־API הציבורי `speak` של שליפה וניגון הקלטה כשהמשתנה חסר, ריק או מוגדר לכתובת חלופית, ללא מעבר ל־WebSpeech. הבדיקה משתמשת במיפוי התוכן האמיתי, ומדמה רשת, מטמון וניגון. אחרי אישור `DEPS_READY` הורצו ב־`aac-heavy` שלוש הבדיקות הממוקדות ו־`check`: הבדיקות עברו; `check` הסתיים ללא שגיאות, עם תשע אזהרות בקיט. הרצת הבדיקות הראשונה נעצרה לפני איסופן בגלל `.svelte-kit/tsconfig.json` חסר; לאחר ש־`check` יצר אותו, ההרצה החוזרת עברה. אימות ההקלטה האמיתית בכפתור "השמע שוב" ממתין לפריסת האינטגרציה ולבדיקת הדפדפן של המתזמר.

## 2026-11-29 21:03 IST — find-letter בהגדרות משותפות ובנתיב האינטגרציה

המשחק משתמש ב־`defineGameSettings` כמקור אמת אחד, עם הידרציה סינכרונית, הגדרות ברירת מחדל לכל המשחק ודריסות חלקיות לפי פרופיל. הוסרו מסלולי fast-path, סינון stale והעתקת snapshot דרך effect. המיגרציות הקיימות ל־v6 נשמרו; המפתח הישן מועבר ונמחק רק אחרי שמירה, והגדרת המכשיר `find-letter-tts-settings` לא שונתה. `contentSelections` נדרס כשדה עליון שלם. עריכות ואיפוס מחזירים `Result` ומודיעים על שמירה רק בעקבות הצלחה מפורשת.

מסך המורה עבר ל־`GameSettingsPage`/`SettingRow`, תוך שמירת הרקע הבהיר, עמודה של 720px, סדר השדות וכרטיס המשחק היחיד. שני פקדי ההקראה נשארו נפרדים בתוך אותו כרטיס, וציר האותיות וציר הניקוד נשארו בכרטיסים נפרדים. פקדי המחזק והפרופילים מגיעים מהקיט. כותרת המשחק מוצגת דרך `title` לאחר תיקון הקיט הנפרד. נוספה מעטפת ממוקמת לצירי התוכן כדי שרכיבי sr-only לא ייצרו גלילה חיצונית.

מסך המשחק נשמר כמקור: הבזק הכרטיס בהצלחה, `CooldownOverlay` בטעות, פס הכותרת, המקשים, הגופנים, הפריסה והאנימציות. `game-state`, `Board`, `LetterCard`, TTS, צלילים ו־CSS המעטפת נשמרו בבתים. השינויים הטכניים הם ניווט דרך `base`, בנייה כפולה לשורש ול־`/games/find-letter`, ו־Promise אתחול משותף לכל המסכים. אין שינוי במפתחות תוכן, בתזמונים או בתדירות הפרס של לוחות×שאלות.

`check` עבר עם תשע אזהרות קיט קיימות. שכבת הנתונים נבדקה ב־53 בדיקות יחידה; קובצי הלוגיקה והבדיקות לא השתנו בסבב התצוגה האחרון. שתי הבניות הסופיות עברו ו־19 חתימות המקור תאמו לבנייה. נפרס רק `lg-find-letter/main`; קישור המשחק הוא https://integration.learn-games.pages.dev/games/find-letter/ . בדיקות השורש עברו: 30 רגרסיות, שמונה בדיקות מעבר state v2 עם שני פרופילים, ו־190 השוואות תצוגה למקור הנקי בשני גדלי מסך. המאמת העצמאי עבר 35 בדיקות חיות וצפה בשמונת הצילומים שלו; סגירת התאמת הקומיט נרשמת בתוצר המשימה לפני מיזוג. טענת חפיפה בשדות ארוכים בוטלה אחרי תיקון סלקטורים בבדיקה; אין שינוי ב־`SettingRow`.

כל 15 כתובות הייצור נשארו זהות לבסיס HTTP. הייצור הישן של find-letter כבר שונה מקוד הבסיס `90d91a3` (ללא מסך פתיחה ועם בורר grid בכותרת), ולכן ההשוואה למימוש הנוכחי נעשתה גם לבנייה נקייה של אותו בסיס; הפער הישן מתועד בנפרד ואינו מיוחס ל־S4. ערכי env אינם זמינים: הקלטות CDN, סרטון Drive אמיתי ו־Fully בטאבלט לא אומתו. אין טענת ניגודיות חדשה למשוב המקורי. בדיקות browser/e2e מקומיות לא הורצו ולא הותקן דפדפן.

## 2026-11-19 11:05

### המשחק רץ על ה-ContentProvider המשותף "אותיות וניקוד" (שלבים 3–4 בתכנית הפלטפורמה)

#### למה

שלב 3: לעטוף את מודל הנתונים (Letter, Vowel, Pair, deck, מיפוי TTS) ב-Provider רב-צירי של הקיט, ושהמשחק יצרוך אותו דרך `resolveGameContent`. שלב 4: אותו Provider משמש גם את הלוטו — לכן הוא נוצר ישר בקיט (`learn-booster-kit/content/hebrew-letters`), והמאגר עבר לשם מכאן (providerization-plan §9: "יוצא רק כשמשחק שני באמת יצרוך אותו" — הלוטו).

#### מה בוצע?

- **תוכן** — `src/lib/content/game-content.ts`: registry משלו עם `hebrewLettersProvider` והצהרה `{ gameId: 'find-letter-game', providerIds: ['hebrew-letters'], defaultProviderId: 'hebrew-letters' }`.
- **המשחק גנרי** — `startBoard` מקבל deck מ-`provider.generateDeck(selection)`, בוחר לוח ב-`pickBoard` (עם `provider.areItemsSimilar`), וממיר לכרטיסי לוח `BoardCard { id, display, speak }` (`content/board-card.ts`; `speak` מ-`getSpeakText`). `Board`/`LetterCard` מציגים את `BoardCard` בלבד.
- **`utils/pick-board.ts`** — `pickBoard` גנרי (`items` + `isSimilar`); אותו אלגוריתם (50 ניסיונות, השלמה עם אזהרה).
- **TTS** — `utils/tts.ts` מקבל `getTtsFilename` ו-`TTS_STATIC_PATH` מהתוכן המשותף; הניגון, ה-cache וה-fallback ל-Web Speech לא השתנו.
- **הגדרות v6** — `selectedLetterIds` + `selectedVowels` → `contentProviderId: 'hebrew-letters'` + `contentSelections: { 'hebrew-letters': { letters, vowels } }` (אותה צורה כמו בלוטו v3). המזהים לא השתנו (legacyCardId / VowelCode), כך שהמיגרציה היא העברת שדות. גישה דרך `currentProvider()` / `currentSelection()` / `updateSelection()` ב-`settings.svelte.ts`.
- **`registerGameSchema('find-letter-game', { currentVersion: 6 })`** — סוגר את "find-letter לא רשום — passthrough" (platform-plan §9.1). `migrateSettings` אידמפוטנטית ולא סומכת על גרסת ה-wrapper: נתונים שנשמרו לפני הרישום מסומנים ב-wrapper כ-v1 גם כשהם v5. היא רצה גם ב-fast-path, ב-subscribe ובמיגרציית המפתח הישן. שלב legacy → v5 נשמר כ-`migrateLegacyToV5`.
- **מסך ההגדרות** — `LetterSelectionGrid` ו-`VowelSelectionGrid` הוחלפו ב-`AxisSelector` של הקיט, כרטיס לכל ציר של ה-Provider (`axes={[axis]}`) עם `enforceMinSelected` (מינימום 2 אותיות / ניקוד 1 — כמו קודם, נאכף בלי הודעה) ו-`defaultSelection` (כפתור "ברירת מחדל"). "נקה הכל" משאיר את המינימום כמו קודם.
- **נמחקו** — `lib/data/{letters,vowels}.ts`, `lib/utils/{letters,pair}.ts` וה-tests שלהם (עברו לקיט), `LetterSelectionGrid`/`VowelSelectionGrid`. מ-`language.ts` ירדו `vowelName*` (עברו ל-`hebrewLettersLanguage`) ו-`minimumLettersHint` / `minimumVowelsHint` (לא בשימוש).

#### הבדלים ויזואליים (מסך ההגדרות בלבד)

- אריח נבחר מלא בצבע ה-brand (כחול כהה) במקום רקע לבן עם מסגרת כתומה; אריח לא נבחר `surface-sunken`.
- "סמן הכל" / "נקה הכל" / "ברירת מחדל" הם כפתורי טקסט במקום pills כתומים/אפורים.
- ליד כל ציר מוצגים שמו ומונה (`אותיות (26/26)`, `ניקוד (1/10)`) — מתחת לכותרת הכרטיס.
- גופן האותיות Heebo של ה-theme ב-1.5rem (override מקומי `.fl-axis-letters`) במקום David/serif.

מסך הפתיחה ומסך המשחק ללא שינוי.

#### ידוע — לא שונה כאן

- **fast-path של ההגדרות קורא את צורת state v1** (`profile.config.gameSettings`) — מאז ש-profile-manager שומר v2 הוא לא מוצא כלום, וההגדרות מגיעות דרך `subscribeGameSettings` אחרי `boosterService.init`. תיקון ידרוש בדיקה של לוגיקת ה-"stale" ב-subscribe.
- **צמדי הדמיון חלים רק על צירופי פתח** (המזהים בטבלה הם legacyCardId) — כך גם לפני ה-Provider.

#### בדיקות

127 → 42: ‏98 בדיקות התוכן (data/letters, data/vowels, utils/pair, ו-utils/letters חוץ מ-pickBoard) עברו לקיט עם התוכן (`packages/learn-booster-kit/test/content/hebrew-letters/`: data 27, pair 45, similarity-tts 26). `pick-board.test.ts` — 10 בדיקות pickBoard הישנות (מ-utils/letters.test ו-utils/pickBoard.test) + 2 חדשות; `settings-migration.test.ts` +8 ל-v6 (ה-12 הקיימות בודקות את `migrateLegacyToV5`); `game-content.test.ts` 3 חדשות. `bun run check`: 0 שגיאות / 10 אזהרות (אותן אזהרות בקיט). `bun run build`: עובר.

---

## 2026-11-19 10:50

### מסך ההגדרות — `SegmentedControl` ו-`Card` של הקיט

- **גודל לוח** — ה-`size-picker` המקומי (כפתורים עם `aria-pressed` בתוך `role="radiogroup"`) הוחלף
  ב-`SegmentedControl` של הקיט (`role="radio"` + `aria-checked` + ניווט חיצים). ה-`<label for="grid-size">`
  שהצביע על id שלא קיים הפך ל-`<span>`, והשם הנגיש עבר ל-`aria-label`.
- **כרטיסי הסקשנים** — `<section class="card">` → `Card` (elevated) של הקיט. ה-CSS המקומי של `.card`,
  `.size-picker` ו-`.size-btn` נמחק.
- **מחרוזות** — `הכל (N)` ו-`טוען…` הקשיחים עברו ל-`language.allCellsLabel` / `language.loadingLabel`.
- **נשאר מקומי** — כפתור "חזרה למשחק" הירוק (אין לו variant ירוק בקיט), הסליידרים וה-checkboxes.

הבדל ויזואלי: ה-`SegmentedControl` קטן מעט יותר מהבורר הקודם, בפינות `radius-md` במקום pill,
וטקסט הבחירה בצבע ה-brand. הכרטיסים ברדיוס `radius-lg` (20px) במקום 16px.

---

## 2026-11-19 10:40

### מיגרציה לקומפוננטות ול-theme של הקיט (שלב 1 בתוכנית הפלטפורמה)

ה-shell וה-UI של המשחק עברו מקומפוננטות מקומיות לקומפוננטות של `learn-booster-kit`.
ה-theme הוא `find-letter`. ההתנהגות לא השתנתה: AdminGate, booster, `settings`/`configManager`, TTS,
cooldown, והפיצול מסך פתיחה → `/play` (gesture לאודיו).

#### מה בוצע?

- **Theme** — ‏`app.html` קובע `<html data-theme="find-letter">` (בזמן SSR, בלי הבהוב), ו-`app.css` מייבא
  את `learn-booster-kit/styles` (tokens, themes, אנימציות, fonts). הפונט של הדף הוא `--theme-font-body` (Heebo).
- **מסך פתיחה (`/`)** — ‏`StartScreen` של הקיט: `background="none"` (ה-gradient של ה-layout נשאר),
  CTA בצבע `secondary` עם `PlayIcon`. האות המונפשת היא `heroIllustration`, והטיפ הוא `secondaryActions`.
  גלגל ההגדרות בפינה: `AdminGate` + `IconButton` + `SettingsIcon`.
- **מסך משחק (`/play`)** — ‏`GameShell layout="fill" background="none"` + `HeaderBar balanced`:
  "השמע שוב" = `IconButton solid secondary showLabel` + `SpeakerIcon`; "משחק חדש" = `Button secondary sm`;
  הניקוד = `ScoreBadge`; הגדרות = `AdminGate` + `IconButton`.
- **Cooldown** — ‏`CooldownOverlay` של הקיט עם `position="absolute"` (מכסה את אזור המשחק בלבד, ה-header גלוי),
  `ariaLabel` ו-`message` מ-`language.ts`.
- **לוח וכרטיסים** — ‏`Board`/`LetterCard` נשארו מקומיים (לוגיקת משחק) אבל צבעיהם מה-theme:
  `--theme-accent-frame` למסגרת, `--theme-feedback-success(-bg)` להצלחה, `--theme-brand-primary` לאות.
  האנימציות `shake`/`pop-success` המקומיות הוחלפו ב-`lbk-anim-shake`/`lbk-anim-pop` של הקיט (keyframes זהים).
- **נמחקו** — ‏`_components/HeaderBar.svelte`, `_components/CooldownOverlay.svelte` (+ הטסט ה-skipped שלו),
  ו-`lib/utils/cooldown.ts` (+ 9 הטסטים שלו). החישוב קיים בקיט (`cooldownProgress`) ונבדק שם.
  ספירת הטסטים של האפליקציה ירדה מ-136 ל-127 בגלל זה.
- **`language.ts`** — ‏`progressLabel` (היה "לפרס" קשיח ב-`/play`) ו-`startScreenHeroLetter`.

#### עיטורים מקומיים מעל הקיט

כדי לשמור על המראה, כמה פרטים נשארו כ-CSS מקומי עם class שמועבר לקומפוננטת הקיט:
gradient + pulse ל-CTA (`fl-start-cta`), gradient ל"השמע שוב" (`fl-repeat-btn`), גודל טקסט ל"משחק חדש"
(`fl-new-game`) וצבע brand לניקוד (`fl-score`). ה-CSS הזה של הקומפוננטה אינו ב-`@layer` ולכן גובר על utilities
של Tailwind בלי `!important`. הצבעים נלקחים מה-theme.

#### הבדלים ויזואליים ידועים (מול לפני — צילומים ב-`learn-games-reports/p1/`)

- פונט Heebo (ה-theme) במקום `"Segoe UI", Tahoma…`.
- כפתור ההתחלה רחב וגבוה מעט יותר (`Button lg` ברוחב `max-w-xs`), והמרווחים במסך הפתיחה גדולים מעט יותר.
- רקע ה-overlay של ה-cooldown כהה מעט יותר (`--theme-surface-overlay`) ובלי blur; הספרה בצבע `feedback-error`.
- גלגל ההגדרות הוא `SettingsIcon` של הקיט, על רקע `surface-sunken` ובלי סיבוב ב-hover.

---

## 2026-05-28 15:30

### LetterSelectionGrid — הצגת אות בלי פתח

בגריד "אותיות להצגה" ב-`/settings`, כל אות הופיעה עם פתח (`אַ`, `בַּ`, `בַ`, `גַ`, …). זה היה הגיוני כשהמשחק תמך רק בפתח, אבל עכשיו שיש 10 ניקודים, ניקוד הפתח בתצוגה הזו מטעה — נראה כאילו הפתח הוא ניקוד "ראשי" של הבחירה.

**שינוי:** ב-`routes/_components/LetterSelectionGrid.svelte:55` — `{card.display}` (= `legacyDisplayPatah`, האות עם פתח) → `{card.letter.displayChar}` (האות בלבד, עם דגש/שיניים אם רלוונטי).

תוצאה: הגריד מציג עכשיו `א`, `בּ` (דגושה), `ב` (רפה), `ג`, `ד`, …, `שׁ` (ימנית), `שׂ` (שמאלית), `ת` — בלי ניקוד.

`LetterCard.svelte` (במשחק עצמו) **לא נגעו** — שם המשך להציג `card.display` עם הניקוד הנבחר. רק התצוגה של בחירת אותיות בהגדרות השתנתה.

---

## 2026-05-28 15:10

### סבב 5 — סקירת איכות TTS ידנית + 11 החלפות master

המשתמש עבר ידנית על כל קבצי ה-TTS (126/156) דרך HTML viewer חדש שבנינו בסשן (`tts-review/batch/all.html` — עם UI מלא לסימון OK/Bad/Skip + בחירת variant + תיעוד הערות + tab-navigation ידידותי + auto-save ל-localStorage + ייצוא Markdown report).

הדוח: 115 OK, 9 בעייתיים, 2 skip, 7 variant choices.

#### מה בוצע?

**1. UI לסקירת איכות (`tts-review/batch/all.html`)**
- ‏החלפת ה-`<audio controls>` המובנים בכפתור `▶` משלנו (controls המובנים tabindex=-1 — לא חוטפים focus)
- ‏Tab order: `▶` → ✅ OK → ❌ Bad → ⏭️ Skip → note → next row
- ‏Keyboard shortcuts: `1`/`2`/`3` למיון מהיר, `Space` להשמעה
- ‏Variant rows: לכל קובץ עם variants (10 slots: Chi/Hi/Tsai ב-hirik, 7 ב-shuruk) נטענות שורות variants מתחתיו עם כפתור 👑 best
- ‏auto-save ב-localStorage + 3 כפתורי toolbar: 📋 Copy report, 💾 Download JSON, 🗑️ Reset
- ‏עדכון תוכן הדף לשקף את המצב הסופי (6 ניקודים פעילים, צירה ו-קובוץ עם תיקיות נפרדות במקום SHARED)

**2. החלפת 11 master files ב-`assets/shared/tts/find-letter/`**

7 variant choices:
- ‏hirik/Chi.mp3 ← Chi-v6-chi-only.mp3
- ‏hirik/Tsai.mp3 ← Tsai-v7-accent-noniqqud.mp3
- ‏shuruk/{Au,Gu,Hu,Vu,Fu}.mp3 ← variants המתאימים

4 sibling substitutions (סגול = צירה, שורוק = קובוץ במבטא ישראלי):
- ‏tzere/Zei.mp3 ← segol/Ze.mp3
- ‏kubutz/Guu.mp3 ← shuruk/Gu.mp3 (כבר אחרי החלפת variant)
- ‏kubutz/Vuu.mp3 ← shuruk/Vu.mp3 (כבר אחרי החלפת variant)
- ‏kubutz/Zuu.mp3 ← shuruk/Zu.mp3

`bun run sync:assets` הצליח — 6 קבצים עלו חדשים ל-R2, השאר היו כבר עם content זהה ל-variant מהריצה הקודמת (יום 27/5). ETag ב-CDN מאומת.

**3. תיעוד מלא של ה-speak texts (`tts-review/speak-texts.md`, חדש)**

374 שורות. מקור-אמת לכל 156 קבצי MP3 בשימוש: לכל אות × ניקוד פירטנו (a) App key — מה ה-runtime מחפש ב-`TTS_FILES`, (b) Speak ל-Eleven — מה נשלח בייצור (עם overrides — fa_rafe Latin, tz Latin, ch hirik = "חִ"), (c) Filename, (d) Variant נבחר אם רלוונטי. כולל סיכום של 17 הקבצים הבעייתיים עם פתרון לכל אחד.

**4. עדכון results.md** — סבב 5 בראש הקובץ.

#### החלטות

- **גישת `cp` על master, לא שינוי mapping**: שמרנו על `letters.ts:VOWEL_FILE_INFO` ללא שינוי — רק תוכן הקבצים ב-`assets/` הוחלף. ‏ה-mapping בקוד נשאר זהה, ה-CDN מקבל content חדש דרך sync. סיבה: אין dead files ב-R2, ה-key ב-`TTS_FILES` קצר ויציב.
- **‏Variant choices ידוע ב-tts-review בלבד**: שמות הקבצים `Chi-v6-chi-only.mp3` נשארים ב-`assets/` ב-R2 אבל ‏אפליקציה לא מבקשת אותם. הם משמרים כ-fallback אם נרצה להחליף שוב.

#### מה לא נעשה

- **4 בעיות חולם** (Cho, Sino, Chro, So) — אין sibling צלילי. ממתינים להקלטה ידנית או re-record עתידי.
- **2 sibling שלא נבדקו** (segol/Sine, kubutz/Sinuu) — המשתמש לא הספיק לסקור. אם יהיו OK, ניתן להחליף את tzere/Sinei ו-shuruk/Sinu בעתיד.
- **~30 קבצים שלא נסקרו** (רוב kubutz מ-Aauu ועד Tavuu, כמה ב-segol) — לא נחשבו דחופים.

---

## 2026-05-28 14:00

### הסרת חטף-פתח וחטף-סגול ממערכת הניקודים

החלטה מודעת: שני סוגי החטף יוסרו מהמשחק. הם נוספו ב-Phase 3 ויוצרו עבורם MP3 ב-Phase 4, אבל בהחלטה פדגוגית הם לא מועילים ברמת הלימוד של המשחק. הסרה ברמת הקוד בלבד — קבצי האודיו (52 ב-R2 ו-`assets/`) נותרים זמנית; ינוקו בנפרד.

#### מה בוצע?

**שכבת data (`src/lib/data/`)**
- ‏`vowels.ts`: הסרת 2 entries מ-`VOWELS_BY_CODE` (`hataf-patah`, `hataf-segol`), הסרה מ-`VowelCode` union, הסרה מ-`ALL_VOWELS` array, עדכון comments. הקובץ עכשיו 10 ניקודים במקום 12.
- ‏`vowels.test.ts`: הסרת 2 טסטים ייעודיים, עדכון `toHaveLength(12)` → `toHaveLength(10)`. נוסף טסט חדש שמוודא ש-`hataf-patah` ו-`hataf-segol` **לא** קיימים יותר.

**שכבת TTS mapping (`src/lib/utils/letters.ts`)**
- הסרת 2 entries מ-`VOWEL_FILE_INFO` (`hataf-patah` עם `hatafPatah/`, `hataf-segol` עם `hatafSegol/`).
- עדכון comment של `VOWEL_FILE_INFO` — `tzere, kubutz` הם הניקודים היחידים שמשמרים directory ייעודי (לשם דיוק; קודם היה גם `hatafPatah, hatafSegol`).
- ‏`letters.test.ts`: הסרת 2 codes מ-`VOWELS_WITH_MP3` בטסט 21.

**שכבת שפה (`src/lib/services/language.ts`)**
- הסרת `vowelNameHatafPatah` ו-`vowelNameHatafSegol`.

**שכבת settings migration (`src/lib/stores/settings-migration.ts`)**
- ‏Schema version עולה: `4 → 5`. שלב migration חדש שמסנן `hataf-patah` ו-`hataf-segol` מתוך `selectedVowels` של משתמשים קיימים. אם אחרי הסינון `selectedVowels` ריק — fallback ל-`['patah']`.
- ‏מבנה חדש: `const REMOVED_VOWELS = new Set([...])` ופונקציה `stripRemovedVowels`. זה ה-pattern לשימוש כשמסירים עוד ניקודים בעתיד — פשוט להוסיף לסט.
- ‏`settings.svelte.ts`: `schemaVersion: 5` ב-`makeDefaults`.
- 3 טסטים חדשים ב-`settings-migration.test.ts`: סינון hataf, fallback ל-patah, ו-no-op כש-v4 בלי חטפים.

#### החלטות ארכיטקטורה

- **‏UI auto-update**: ‏`VowelSelectionGrid.svelte` בנוי גנרי על `ALL_VOWELS.map(...)`. לא נגעתי בו — ה-checkboxes של החטף ייעלמו לבד.
- **‏R2 cleanup דחוי**: 52 קבצי MP3 ב-R2 (`shared/tts/find-letter/hatafPatah/`, `hatafSegol/`) ועותקים מקבילים ב-`assets/` יוסרו בנפרד. הם מתים — אף קוד לא יבקש אותם — אבל לא קריטי שיתחיל מיד.
- **תיעוד היסטורי נשמר**: `tts-review/batch/hatafPatah/judge-report.md` ו-`hatafSegol/judge-report.md` נשארים ב-git כתיעוד שהם נוסו ושהוסרו בכוונה.

#### תוצאות

- ‏`bun run --filter find-letter-game check`: 0 errors, 10 warnings (pre-existing).
- ‏`bun run --filter find-letter-game test`: 136 passed, 2 skipped (+3 חדשים בנטו).

---

## 2026-05-27 18:30

### Phase 4 — חיבור TTS לכל הניקודים החדשים (העלאה ל-R2 + מיפוי)

239 קבצי MP3 של 8 ניקודים (חיריק, סגול, צירי, חולם, שורוק, קובוץ, חטף-פתח, חטף-סגול) הועלו ל-R2, ו-`TTS_FILES` הורחב כך שהמשחק יודע לבחור את הקובץ הנכון לכל צירוף `letter × vowel`. עד הקומיט הזה, הקבצים נוצרו ב-`tts-review/batch/` אבל לא היו ב-CDN ולא היה מיפוי — הניקודים החדשים נפלו ל-Web Speech.

#### מה בוצע?

**1. העלאה ל-R2 (`tzlev-static`, prefix `shared/tts/find-letter/`)**

- 239 קבצים ב-8 תיקיות-משנה: `hirik/` (42), `segol/` (26), `tzere/` (26), `holam/` (26), `shuruk/` (41), `kubutz/` (26), `hatafPatah/` (26), `hatafSegol/` (26).
- ‏הקבצים הועתקו אל `assets/shared/tts/find-letter/<vowel>/` בשורש המונורפו (תיקייה חדשה), ואז `bun run sync:assets` (סקריפט קיים) העלה הכול ל-R2 עם hash dedup.
- ‏8 כשלי `fetch failed` זמניים נפתרו בריצה שנייה של אותו סקריפט.
- אומת ב-CDN HEAD שדגימה מכל תנועה מחזירה 200.

**2. מיפוי `TTS_FILES` (`src/lib/utils/letters.ts`)**

- ‏המיפוי פוצל ל-`TTS_FILES_BASE` (פתח+קמץ+שווא, flat) ו-`VOWEL_FILE_INFO` (8 הניקודים החדשים בתיקיות-משנה).
- ‏IIFE שמחבר `speakBase` (char או speakChar) עם `vowel.speakSuffix` ומייצר ~184 entries אוטומטית — שווה-ערך ל-key שמיוצר ב-runtime על ידי `makePair`.
- ‏נוספו 10 entries ידניים לקמץ עבור אותיות שבהן `legacySpeakPatah` חורג מהנוסחה הכללית (b/k/p — דגש; tav/q — אות שונה; z/tz — accent tag; aa — גרונית; sh — שיניים; f_rafe — תעתיק לטיני).
- ‏סה"כ ה-`TTS_FILES` עלה מ-~40 ל-~234 entries.

**3. עדכון טסט 21 (`letters.test.ts`)**

- ‏בדיקת "כל קובץ ב-TTS_FILES בשימוש" הסתמכה על deck של `patah + none` בלבד; הורחבה לכלול את כל 11 הניקודים עם MP3 (`'patah', 'kamatz', 'hirik', 'segol', 'tzere', 'holam', 'shuruk', 'kubutz', 'hataf-patah', 'hataf-segol', 'none'`). 134 tests passing.

**4. פריסה ל-dev**

- ‏`https://dev.find-letter-game.pages.dev` — deployment `c08c6beb` עם המיפוי המלא.

#### החלטות ארכיטקטורה

- **תיקיות-משנה ב-R2 לפי ניקוד** (`<vowel>/<file>.mp3` במקום flat) — שומר על namespace נקי כשיש 250+ קבצים, ומקל על דיבוג והחלפת קבצים פר-ניקוד.
- **יצירה תכנותית של ה-entries (IIFE) במקום 184 שורות ידניות** — מבטיח שה-key מתאים בדיוק למה ש-`makePair` מייצר ב-runtime (משתמש באותו `speakSuffix` מ-`vowels.ts`), ומקל על הוספת ניקודים בעתיד.
- **tzere, kubutz, hataf-patah, hataf-segol מקבלים תיקיות ייעודיות** ולא משתפים עם sister vowel — מסמך התכנון `tts-files-mapping-plan.md` שמר שיתוף כברירת מחדל, אבל הקלטות נפרדות נוצרו כבר ב-batch ונמצאות ב-R2, אז עדיף לתת לכל ניקוד את הצליל הייחודי שלו.
- **sin עדיין משתף את `שׁ` (Shi/She/...)** — לא הוסף `speakChar: 'ס'` ל-sin ב-data layer, כדי לא להחיל שינוי התנהגות מעבר ל-scope של הקומיט. זה משמר את ההתנהגות הקיימת מ-`שְ` (sin נשמע כמו shin) — חוסר עקביות מודעת, ראה הערה ב-TTS_FILES_BASE.

#### מעקפים ופתרונות

- **המניפסט של sync-assets שומר רק הצלחות** — כשהיו 8 כשלי `fetch failed` זמניים, ריצה שנייה של אותו סקריפט דילגה על 231 ההצלחות וניסתה רק את ה-8 הכושלים (כולן הצליחו). זו תכונה רצויה של הסקריפט הקיים.

#### איכות הצלילים — לא נבדקה

- ‏ה-`judge-report.md` בכל תיקיית `batch/<vowel>/` נבדק רק עבור hirik (מלא), segol (חלקי, 17 timeouts), ושאר 6 הניקודים נבדקו רק עבור Fe ו-Tsa (24 `? not tested` בכל אחד). המשתמש יבדוק אחרי הפריסה והחלפות יבוצעו לפי הצורך.

#### קבצים שהשתנו

- `src/lib/utils/letters.ts` — הרחבת TTS_FILES + IIFE + 10 entries לקמץ
- `src/lib/utils/letters.test.ts` — עדכון בדיקה 21 לכל הניקודים
- ‏(monorepo root) `assets/.sync-manifest.json` — manifest חדש עם hashes של 239 קבצים

---

## 2026-05-17 — תיקון UI

הוסר ה-panel של בחירת גודל הגריד (2x3, 3x3, 3x4, 4x4) מ-HeaderBar.
המשתמש דיווח שהוא מבלבל; ההגדרה נשארה במסך `/settings` בלבד.

---

## 2026-05-17 20:10

### Phase 1 — Refactor: פיצול `LetterCard` ל-`Letter` + `Vowel` + `LetterVowelPair` (ניטרלי למשתמש)

ריפקטור מבנה הנתונים הפנימי מ-`LetterCard` (אות+ניקוד מקובעים יחד)
למודל נפרד `Letter × Vowel → LetterVowelPair`. המשתמש לא רואה שום שינוי.

#### מה בוצע?

**1. קבצי data חדשים**
- `src/lib/data/letters.ts` — 26 ערכי `Letter` עם `legacyCardId` ו-`legacySpeakPatah`/`legacyDisplayPatah` לתאימות מלאה.
- `src/lib/data/vowels.ts` — 2 ערכי `Vowel`: `patah` ו-`none` (פאזה 1).

**2. utils חדש**
- `src/lib/utils/pair.ts` — `makePair()`, `generateDeck()`, `isValidCombination()`.
  - `makePair(letter, patah).{id,display,speak}` זהה בדיוק ל-`LetterCard` הישן עבור כל 26 האותיות (regression tests).

**3. עדכון settings + migration**
- `settings.svelte.ts` — הוסף `schemaVersion: 4` ו-`selectedVowels: ['patah']` ל-`makeDefaults()`.
- `settings-migration.ts` — migration v3→v4 ו-v2→v4: מוסיף `selectedVowels: ['patah']`, מעדכן `schemaVersion: 4`.

**4. עדכון `letters.ts` + `game-state.svelte.ts`**
- `LetterCard` הפך ל-type alias של `LetterVowelPair`.
- `pickBoard()` מקבל `pairs: LetterVowelPair[]` במקום `selectedLetterIds`.
- `getLettersByIds`, `getLettersForGroups` הוסרו (לא בשימוש).
- `game-state.svelte.ts`: `startBoard()` קורא ל-`generateDeck(settings.selectedLetterIds, settings.selectedVowels)` לפני `pickBoard`.

**5. עדכון test suite**
- `letters.test.ts` עודכן לעבוד עם API החדש (pairs במקום selectedLetterIds).
- tests חדשים: `letters.test.ts` (data), `vowels.test.ts`, `pair.test.ts` (42 tests), `pickBoard.test.ts` (integration).
- `settings-migration.test.ts`: tests חדשים ל-v3→v4 ו-v2→v4.
- סה"כ: 113 tests עוברים (1 pre-existing failure).

#### החלטות ארכיטקטורה

- **`legacySpeakPatah` ו-`legacyDisplayPatah` ב-`Letter`**: במקום לחשב את ה-speak מ-suffix, שמרנו את הערכים הישנים המדויקים. זאת כי ל-8 אותיות יש חריגים (za='זַה', tza='[Israeli accent] צַה', qa='כָּא', tav='טָא', וכו'). גישה זו מבטיחה 100% תאימות עם TTS_FILES.
- **`selectedVowels` ב-settings ו-migration**: ב-defaults ה-`schemaVersion: 4` נוסף כ-data key, ולא כ-metadata. זה מאפשר גרסאות migration עתידיות ושמירה ב-localStorage/profile.

#### Evidence ויזואלי (screenshots ב-/tmp/find-letter-phase-1/)
- `phase1-board.png` — לוח 3×4 עם 12 אותיות עם פתח — זהה לקיים.
- `phase1-settings.png` — מסך ההגדרות **ללא** fieldset ניקוד (כנדרש).
- `phase1-desktop.png`, `phase1-main.png` — מסך פתיחה.

#### קבצים שהשתנו
- `src/lib/data/letters.ts` (חדש)
- `src/lib/data/vowels.ts` (חדש)
- `src/lib/data/letters.test.ts` (חדש)
- `src/lib/data/vowels.test.ts` (חדש)
- `src/lib/utils/pair.ts` (חדש)
- `src/lib/utils/pair.test.ts` (חדש)
- `src/lib/utils/pickBoard.test.ts` (חדש)
- `src/lib/utils/letters.ts` (עדכון: type alias, pickBoard חדש, הסרת deprecated functions)
- `src/lib/utils/letters.test.ts` (עדכון: API חדש)
- `src/lib/stores/settings.svelte.ts` (עדכון: schemaVersion + selectedVowels)
- `src/lib/stores/settings-migration.ts` (עדכון: v3→v4, v2→v4)
- `src/lib/stores/settings-migration.test.ts` (עדכון: tests חדשים)
- `src/lib/stores/game-state.svelte.ts` (עדכון: generateDeck + pairs)

---

## 2026-05-17 12:22

### תיקוני באגים במיגרציה — toJSON + fast-path + intermediate filter

המיגרציה הראשונית (קומיט הקודם) הופיעה ב-Devtools עם 2 באגים שזוהו
בבדיקה ידנית: warnings ב-snapshot ו-DataCloneError שגרם להגדרות לא
להישמר לפרופיל. בנוסף — חוויית טעינה איטית של ההגדרות בריענון
(המתינו ל-boosterService.init שטוען Google Drive).

#### באג 1: `state_snapshot_uncloneable` + DataCloneError

הגדרת `toJSON()` בתוך ה-`$state({...})` object literal **לא נקלטה
נכון** ע"י `$state.snapshot`. ה-snapshot ניסה לעשות `structuredClone`
על האובייקט (כולל המתודה), נכשל ב-warning, וה-snap המוחזר עוד
הכיל את ה-`toJSON` כפרופ. כש-snap עבר ל-`updateGameSettings` →
`cloneConfig` של הקיט (שמשתמש ב-`structuredClone`), הוא נכשל ב-
`DataCloneError` והפרופיל **לא הסתנכרן**. למרות שהמשתמש שינה הגדרות,
הם נשארו רק ב-`learn-booster-config` ולא ב-`learn-booster-profiles:v1`,
ובריענון הם אבדו (כי הפרופיל היה ה-source of truth).

**תיקון:** הסרת `toJSON` מתוך ה-`$state` literal. במקום זה — פונקציה
exported `dataSnapshot()` שבונה plain object ידנית מ-DATA_KEYS, כולל
deep-copy של arrays כדי לפרק את ה-$state proxy. ה-snap בטוח להעבר
ל-`structuredClone`.

#### באג 2: settings טוענות באיטיות (חכייה ל-Google Drive)

`configManager.getGameSettings()` חוזר עם `undefined` עד שה-init של
ה-Kit מסיים — כולל טעינת videos מ-Google Drive (איטי). זה גרם ל-
settings UI להציג defaults בהתחלה ואז "לקפוץ" לערכי המשתמש.

**תיקון:** Fast-path — קריאה ישירה מ-`learn-booster-profiles:v1`
ב-localStorage **לפני** ה-Kit init. ה-settings מופיעות מיד עם הערכים
הנכונים מהפרופיל. ה-Kit init ממשיך ברקע ולא חוסם.

#### באג 3: Stale `learn-booster-config` יוצר flicker

ה-Kit שומר 2 העתקים של ה-config: `learn-booster-profiles:v1` (source
of truth) ו-`learn-booster-config` (cache). אחרי שבאג 1 הופצע, ה-cache
היה מסונכרן עם ערכים ישנים בעוד שהפרופיל היה מאוחר. בעת init, הקיט
טוען מה-cache ומודיע ל-listeners. ה-`subscribe` callback שלנו היה
מעדכן את settings לערכי ה-cache הישן (overwrite של fast-path הנכון),
ואחר כך כשהקיט סיים לטעון את הפרופיל — חוזר לערכים הנכונים. תוצאה:
flicker זמני של defaults.

**תיקון:** ב-`subscribe` callback, מתעלמים מ-`s` אם הוא לא תואם את
מה ש-`learn-booster-profiles:v1` מכיל באותו רגע. הקאש יכול להיות
stale; הפרופיל הוא ה-source of truth.

#### Regression tests

נוסף `settings.regression.test.ts` (6 בדיקות):

- ה-`$state` object לא חושף `toJSON` (regression guard לבאג 1)
- `dataSnapshot()` מחזיר plain object עם DATA_KEYS בלבד
- `dataSnapshot()` עובר `structuredClone` בלי לזרוק
- `selectedLetterIds` מקבל deep-copy (לא proxy)
- `dataSnapshot()` עוקב אחר שינויי $state
- `JSON.stringify(dataSnapshot())` תקין ו-roundtrip-able

#### Logging

נוסף flag `TRACE` בקובץ + פונקציה `log()`. ברירת מחדל: `false`.
להפעלה ידנית בעת דיבוג עתידי, מציג כל פעולה (fast-path, $effect,
subscribe) עם timestamps.

---

## 2026-05-17 10:43

### מיגרציה: SettingsStore → configManager (POC)

החלפת ה-storage backend של ה-settings מ-localStorage ישיר למערכת
הפרופילים של הקיט (`learn-booster-kit/configManager`).

#### מה השתנה?

- `class SettingsStore` הוסר → `export const settings = $state({...})`
- מקור-אמת יחיד: `makeDefaults()` + `type FindLetterSettings = ReturnType<typeof makeDefaults>`
- derivations (`totalCellsInGrid` וכו') נשארות על `settings` כ-reactive getters
- echo cancellation עם JSON.stringify compare (לא flag)
- מיגרציה חד-פעמית מהמפתח legacy `find-letter-game-settings`

#### השלכות חיוביות

- settings נשמרות תחת הפרופיל הפעיל
- החלפת פרופיל מחליפה אוטומטית את כל ה-settings
- בעתיד: אם יהיה backend sync, find-letter יקבל אותו "חינם"

#### מה לא השתנה?

- ה-API של `settings` לצרכנים (אפס שינויים בקומפוננטות)
- ה-migration logic מ-v1/v2/v3 (`migrateSettings` נשאר)
- שמות שדות, defaults, derivations

#### בדיקות

- כל הטסטים הקיימים עוברים (`bun run --filter find-letter-game test`)
- `bun run check` עובר
- ניסוי בעבודה ידנית של המפעיל לפני merge

#### הערות מימוש

- `configManager` namespace נוסף לקיט (commit 1 על אותו branch) כ-`export * as configManager from "./lib/config/config-manager"` — additive, ללא breaking changes
- תוך כדי, תוקן pre-existing TypeScript bug בקיט (`err<ValidationError>` → `err({ kind: "validation" as const, ... })`) שנחשף בגלל ה-namespace import

---

תיעוד התקדמות פיתוח של משחק "איפה האות?" — תרגול זיהוי אותיות עברית בקול ובמראה.

**Live URLs:**

- **Production**: https://find-letter-game.pages.dev (Cloudflare Pages — main branch)
- **Dev (Cloudflare)**: https://dev.find-letter-game.pages.dev (Cloudflare Pages — dev branch)
- Dev (פנימי): https://musicode-find-letter.nue.tuns.sh (HMR, tuns.sh)
- Preview (פנימי): https://musicode-find-letter-preview.nue.tuns.sh (build, tuns.sh)

---

## 2026-05-16 01:35

### הפרדת מסך פתיחה ממסך משחק — `/` ↔ `/play` לעקיפת autoplay policy

עד עכשיו ה-route `/` היה גם מסך הפתיחה וגם מסך המשחק. הבעיה: התלמיד מגיע ל-`/`, ה-game state מתאתחל ב-`onMount`, ו-`Audio.play()` של ה-TTS נחסם ע"י הדפדפן כי אין user gesture חי (במיוחד ב-iOS Safari). הפתרון: פיצול ל-`/` (פתיחה עם CTA) ו-`/play` (משחק), כך שה-`resetGame` רץ בתוך `onclick` של הכפתור — gesture חי, האודיו עובד.

#### מה בוצע?

**1. `routes/+page.svelte` — שכתוב מלא למסך פתיחה**

- מסך נחיתה ייעודי עם hero, אות-לוגו `בַּ`, כותרת, subtitle, CTA "להתחלת המשחק"
- אייקון הגדרות בפינה (גלגל SVG) עטוף ב-`AdminGate` — מורה יכול לקפוץ ל-`/settings` בלי להיכנס למשחק
- ה-`handleStart()` עושה `gameState.resetGame()` ואז `goto('/play')` — שניהם בתוך call-stack של ה-click → ה-`Audio.play()` ב-`startBoard()` עובר את autoplay policy
- מסיר את כל הלוגיקה של הלוח, `ProgressWidget` ו-`COOLDOWN` (עברה ל-`/play`)

**2. `routes/play/+page.svelte` (חדש) — מסך המשחק**

- מכיל את הלוח, `HeaderBar`, `ProgressWidget`, ו-`CooldownOverlay`
- ה-`onMount` בודק `gameState.status === 'IDLE'` — אם נכנסו ישירות ל-`/play` (refresh/URL), מחזיר ל-`/` (אין gesture). כניסה תקינה היא רק דרך מסך הפתיחה
- מאתחל `boosterService` רק אם `settings.boosterEnabled`

**3. `routes/settings/+page.svelte` — "חזרה למשחק" מאפס + הולך ל-`/play`**

- כפתור החזרה היה `goto('/')` — עכשיו `gameState.resetGame() + goto('/play')` בתוך אותו click
- מאפס את ה-state כדי שהגדרות חדשות יחולו (`gridSize`, `boardsPerSet`, וכו') ולא ייווצרו מצבי "14/12" כש-`totalQuestionsPerSet` משתנה באמצע סבב
- bonus: `cooldownMs` max עלה מ-5000 ל-10000ms

**4. `services/language.ts` — 3 מחרוזות חדשות**

- `startScreenSubtitle: "משחק זיהוי אותיות בעברית"`
- `startButtonLabel: "להתחלת המשחק"`
- `startScreenTip: "הקשיבו ולחצו על האות הנכונה"`

#### מעקפים ופתרונות

- **autoplay policy של דפדפנים**: הדפדפן (בעיקר Safari) חוסם `Audio.play()` אם הוא לא בתוך call-stack של event-handler חי. ה-`startBoard()` עושה `setTimeout(250)` ובו `repeatTarget()` עם `Audio.play()` — ה-`setTimeout` שובר את ה-gesture chain. התיקון פה הוא ארכיטקטוני: לוודא שה-`resetGame` קורה תחת click, ושה-`/play` בעצמו לא מאתחל game state אם הוא מצא `IDLE` — מחזיר ל-`/`.

#### החלטות ארכיטקטורה

- **שני routes במקום state machine ב-`/`**: יכולנו להישאר ב-route אחד ולהוסיף `{#if showStartScreen}`. בחרנו ב-routes כי: (א) מאפשר deep-link ל-`/settings` בלי לעבור דרך הלוגיקה של המשחק, (ב) מוודא שה-game state נטען בעצלן רק כשנכנסים ל-`/play`, (ג) מסיר תלות בין hero ו-game logic.

---

## 2026-05-12 17:35

### מעבר ל-TTS סטטי דרך CDN (R2), אישור איכותי של 20 קבצים, ניקוי מסך הגדרות

מעבר ארכיטקטוני: אין יותר סינתזת TTS בזמן ריצה. כל קובץ אודיו עובר אישור אנושי לפני שמשתמשים בו, ומאוחסן ב-R2 (`tzlev-static`). זרימת ההשמעה במשחק היא עכשיו fetch ישיר מ-CDN, עם fallback ל-Web Speech בלבד.

#### מה בוצע?

**1. תהליך אישור איכותי של 20 קבצי TTS**

- נוצרה תיקייה `apps/find-letter-game/tts-review/` עם 20 קבצי MP3 ייחודיים (4 צמדים חולקים קובץ: א=ע, ו=ב-רפה, ס=שׂ, ח=כ-רפה; ק=כּ ו-ת=ט אוחדו בקוד).
- `README.md` ו-`results.md` מתעדים את המיפוי של כל קובץ לאותיות שמשתמשות בו, ומשמשים לסקירה ידנית.
- המשתמש האזין לכל קובץ ודיווח על 4 בעיות: Fa נשמע Pa, Ra עם מבטא אמריקאי, Tsa נשמע Sa, Za נשמע Zoa.
- סבב וריאנטים: נוצרו 12 וריאנטים (3 לכל בעיה) עם speak texts שונים בעברית. Tsa ו-Za נפתרו עם `צַה`/`זַה` (פתח+ה במקום קמץ+א). Fa ו-Ra נשארו בעייתיים.
- סבב שני ל-Fa: ניסיון English transliteration (`Fa`) — עבד! ElevenLabs מתעלם באופן עקבי מהבחנת דגש/רפה של פ' בעברית, אבל קורא תעתיק לטיני כפי שהוא נכתב.
- סבב שלישי ל-Tsa: וריאנטים עם ElevenLabs v3 audio tags. `[Israeli accent] צַה` עבד מצוין.
- Ra לא נפתר — `[Israeli accent] רַה` יוצא ר' לשונית במקום גרונית. נשאר עם `רָא` (American R) כפשרה.

**2. שינויי `speak` ב-`letters.ts`**

| אות | speak ישן | speak חדש | סיבה |
|-----|-----------|------------|------|
| `tza` (צ) | `צָא` | `[Israeli accent] צַה` | הצליל "ts" נשמר |
| `za` (ז) | `זָא` | `זַה` | תיקון "Zoa" |
| `fa_rafe` (פ רפה) | `פָא` | `Fa` | תעתיק לטיני — Sarah מתעלמת מרפה |
| `qa` (ק) | `קָא` | `כָּא` | אוחד עם כּ |
| `tav` (ת) | `תָּא` | `טָא` | אוחד עם ט |

**3. העלאה ל-R2 (`tzlev-static`)**

- כל 20 הקבצים הועלו ל-`tzlev-static/shared/tts/find-letter/` דרך `bunx wrangler r2 object put --remote`.
- נגישים ציבורית דרך `https://static.tzlev.ovh/shared/tts/find-letter/<name>.mp3`.
- `.gitignore` ברמת השורש כבר חוסם `*.mp3` — הקבצים לא נכנסים לגיט.

**4. שכתוב `tts.ts` ל-CDN-only**

- הוסר: לוגיקת POST/GET לפרוקסי AAC, חישוב hash.
- נוסף: `getTtsFilename(text)` ב-`letters.ts` — מיפוי `speak → filename` עם נירמול NFC ו-trim.
- חדש: `fetchStaticAudio(filename)` שולף מ-`${VITE_STATIC_BASE_URL}/shared/tts/find-letter/<file>` עם IndexedDB cache.
- כשטקסט לא ממופה או fetch נכשל → `console.error` + Web Speech fallback (כפי שהמשתמש ביקש).

**5. מבחנים חדשים (7 בדיקות ב-`letters.test.ts`)**

- בדיקות 17–23: `getTtsFilename` מחזיר את הקובץ הנכון, מטפל ב-NFC ו-trim, מחזיר `null` לטקסט לא-מוכר.
- **בדיקת כיסוי קריטית** (#22): כל ה-`speak` של `ALL_LETTERS` ממופים ב-`TTS_FILES` — מבטיח שלא תהיה אות יתומה.
- בדיקת yatomut הפוכה (#23): כל קובץ ב-`TTS_FILES` בשימוש על-ידי לפחות אות אחת.
- **סה"כ: 47 בדיקות ירוקות** (היו 40, נוספו 7).

**6. ניקוי מסך הגדרות**

- הוסרה הסקציה "הגדרות TTS" ממסך `/settings` (3 select-ים של provider/voice/model + כפתור "בדוק קול").
- הוסרו הפונקציות `testVoice`, `loadVoicesForCurrentProvider`, `changeProvider`, `changeVoice`, `changeModel`, וה-state `voices`/`loadingVoices`/`currentModels`.
- הוסרו ה-imports של `ttsSettings`, `fetchVoices`, `MODELS_BY_PROVIDER`, `speak`.
- הוסרו CSS classes `.select` ו-`.test-btn` שהפכו unused.
- **לא נמחקו** (לפי בקשת המשתמש): `src/lib/stores/tts-settings.svelte.ts`, `src/lib/utils/voices.ts`, מפתחות `tts*` ב-`language.ts`. אלה יוסרו בסבב נפרד בעתיד.

**7. דפלוי ל-Cloudflare Pages dev**

- `bun run build && bun x wrangler pages deploy .svelte-kit/cloudflare --project-name find-letter-game --branch=dev --commit-dirty=true`.
- כתובת קבועה חדשה: `https://dev.find-letter-game.pages.dev`.

#### החלטות ארכיטקטורה

- **CDN-only במקום dynamic synthesis**: כל קובץ TTS בייצור עובר אישור אנושי. אין יותר סיכון של חוסר עקביות בין סשנים (אם ElevenLabs שינה משהו) או צירוף לא-מאומת שמושמע לתלמיד.
- **המיפוי לפי `speak text`, לא לפי letter ID**: אותה מחרוזת `speak` יכולה לשמש כמה כרטיסים (א/ע משתמשים שניהם ב-`אָא`). מיפוי לפי `speak` נותן de-duplication טבעי. אם בעתיד נרצה ID-based, השינוי קל.
- **TTS tags (`[Israeli accent]`) כחלק מה-`speak`**: לא הופרדו לשדה נפרד. הסיבה: ה-tag הוא חלק אינטגרלי מהוראת ההגייה למודל, וצריך להישמר ב-hash הסטטי. הפרדה תוסיף מורכבות בלי תועלת.
- **שימוש מעורב עברית + אנגלית ב-`speak`**: 19 ערכים בעברית + 1 באנגלית (`Fa`). הסיבה: Sarah/eleven_v3 מתעלם באופן עקבי מהבחנת דגש/רפה של פ' בעברית — אין דרך להפיק "fa" עם קלט עברי. תעתיק לטיני עוקף את הבעיה. נשמר כחריג אחד עם הערה מפורשת ב-JSDoc.
- **לא מוחקים את הקוד הישן בבת אחת**: `tts-settings.svelte.ts`, `voices.ts`, ומפתחות `tts*` ב-language.ts נשארים כ-dead code זמני. הסיבה: בקשת המשתמש לחכות — אולי נחזור אליהם בעתיד.

#### מעקפים ופתרונות

- **`[Israeli accent]` עבד ל-Tsa אבל לא ל-Ra**: ניסינו את אותו tag עם רֵישׁ/רַעַשׁ/רַע — תוצאות סלאביות/לשוניות, לא גרוניות. כנראה Sarah-eleven_v3 לא מכירה ר' אובולרית. נשאר עם `רָא` (American R) כפשרה.
- **`פִיל` (מילה אמיתית) יוצא "pil" ולא "fil"**: זה הוכיח שהבעיה לא בטקסט אלא במודל — Sarah ממש לא יודעת לבטא פ רפה בעברית. אבל `אַף` כן יצא עם "f" (כי ף סופית **חייבת** להיות רפה — אין דגש בסופית). זה אישר שהצליל קיים במודל אבל לא נטרגב. הפתרון: לעקוף עם תעתיק לטיני.
- **Cloudflare Pages דרש `--commit-message` מפורש**: הניסיון הראשון נכשל עם "Invalid commit message, it must be a valid UTF-8 string". סיבה לא ידועה (אולי git tree dirty + תווי עברית בקומיט אחרון?). הוספת `--commit-message="..."` פתרה.
- **שני שמות שלא יודעים מה מיפוי**: `[Israeli accent] צַה` מכיל את כל המחרוזת כולל ה-tag כ-key במיפוי. נשמר NFC normalize ב-`getTtsFilename` כדי שהשוואה תהיה דטרמיניסטית.

---

## 2026-05-12 19:22

### באג "14/12" — איפוס משחק בחזרה מ-`/settings`

תיקון באג שבו מונה הפרס (ProgressWidget) הציג ערך גבוה מהמקסימום (לדוגמה `14/12 לפרס`) אחרי שהמורה שינה הגדרות באמצע משחק וחזר ישירות למסך המשחק.

#### מה בוצע?

- ב-`src/routes/+page.svelte` ה-`onMount` קורא עכשיו ל-`gameState.resetGame()` במקום `gameState.startBoard()`.
- נוספה הערה מפורטת שמסבירה מתי הבאג מתרחש ולמה האיפוס חיוני.

#### השורש של הבאג

המסך `/settings` משנה את `boardsPerSet` / `gridSize` / `questionsPerBoard` / `selectedLetterIds` / `avoidSimilar` ב-`SettingsStore`, אבל **לא** מאפס את מוני הסבב ב-`GameState`. רק `HeaderBar.changeSize()` ו-`HeaderBar.newGame()` קוראים ל-`resetGame()`.

תרחיש שמייצר 14/12:
1. המורה משחק עם `boardsPerSet=3`, `gridSize=2x3` → `totalQuestionsPerSet=18`.
2. אחרי 14 תשובות נכונות (`correctInCurrentSet=14`), המורה נכנס ל-`/settings` ומשנה `boardsPerSet` ל-2.
3. `totalQuestionsPerSet` הופך ל-12 reactively, אבל `correctInCurrentSet` נשאר 14.
4. ProgressWidget מציג `14/12`. הפרס לא יופעל עד שהלוח הנוכחי יסתיים.

#### החלטות ארכיטקטורה

- **איפוס בכל onMount של דף המשחק** (ולא effect/watch ייעודי על שינוי הגדרות): פשוט, צפוי, וקל להבנה לתלמיד/מורה — "כניסה למשחק = התחלה טרייה". `gameState` הוא singleton ב-module scope, אז `onMount` רץ גם בכניסה ראשונית וגם בחזרה מ-`/settings` (SPA navigation).
- **score מתאפס גם הוא**: לא נחשב לבעיה, כי `gameState` ממילא מתאפס בכל רענון של הדף (state חי בזיכרון בלבד).
- **לא נוגעים ב-`learn-booster-kit`**: ה-ProgressWidget של ה-kit לא תוחם value ל-max (יכול להציג 14/12). זה תיקון קוסמטי נפרד שדורש שינוי בחבילה משותפת — לא נחוץ אחרי שהבאג השורשי תוקן.

---

## 2026-05-12 16:20

### תשתית בדיקות, CooldownOverlay, תיקון צמדי דמיון, ובחירת אותיות פרטנית

ארבעה שלבי פיתוח סדרתיים בגישת TDD (vertical slicing): הקמת vitest, חלון cooldown עם טבעת SVG, הגדרה מחדש של צמדי דמיון לצלילי-בלבד, ומעבר לבחירת אותיות פרטנית במסך ההגדרות.

#### מה בוצע?

**1. Phase 0 — תשתית בדיקות (vitest)**

- נוסף `vitest@3` + `jsdom` + `@testing-library/svelte` + `@testing-library/jest-dom` ל-devDependencies.
- נוצר `vitest.config.ts` עצמאי (עם `@sveltejs/vite-plugin-svelte` ישירות — לא `mergeConfig` — בגלל אי-תאימות עם ה-SvelteKit adapter בסביבת jsdom).
- נוצר `vitest-setup.ts` עם `@testing-library/jest-dom/vitest`.
- נוסף `"types": ["vitest/globals"]` ל-`tsconfig.json` לפתרון שגיאות TypeScript על `test`/`expect`.
- `bun run test:run` עובד; `bun run check` ירוק (12 שגיאות pre-existing ב-`learn-booster-kit` — לא קשורות אלינו).

**2. Phase 1 — CooldownOverlay עם טבעת SVG**

- **הבעיה**: מנגנון ה-cooldown הציג רק pill קטן עם מספר. הלחיצות נחסמו בלוגיקה אבל ויזואלית הכרטיסים נראו עדיין לחיצים.
- `src/lib/utils/cooldown.ts` — פונקציה טהורה `computeCooldownView(untilTs, nowTs, durationMs): CooldownView`. ניתנת לבדיקה בלי DOM. 6 בדיקות TDD (9 cases עם `.each`).
- `src/routes/_components/CooldownOverlay.svelte` — overlay מלא-מסך (position:absolute, blur, z-50, pointer-events:auto) עם מודל לבן ב-center. טבעת SVG (r=56, CIRC≈351.86) מתרוקנת מ-100% ל-0% לאורך `cooldownMs`. `setInterval` כל 50ms לאנימציה חלקה.
- `+page.svelte` — הוסר ה-`cooldown-pill` הישן (now/effect/derived + HTML + CSS). נוסף `<CooldownOverlay>`.
- הערה: בדיקות רכיב Svelte 5 דורשות `mount()` שאינו זמין ב-jsdom (SSR limitation). 2 בדיקות סומנו `test.skip`. הלוגיקה הטהורה — 100% מכוסה.

**3. Phase 2 — צמדי דמיון: צלילי בלבד**

- **הבעיה**: `SIMILARITY_PAIRS` ערבב צמדים צליליים עם צורניים. ק+כ, א+ע+ה הופיעו יחד בלוח.
- שינוי שם: `SIMILARITY_PAIRS` → `PHONETIC_SIMILARITY_PAIRS` (מיוצאת).
- **5 צמדים חדשים שנוספו**: ק↔כּ (`qa`↔`ka`), א↔ה (`a`↔`ha`), ע↔ה (`aa`↔`ha`), ס↔ז (`sa`↔`za`), צ↔ט (`tza`↔`ta`).
- **8 צמדים צורניים שהוסרו** מהלוגיקה הפעילה: בּ↔בַ, כּ↔כַ, פּ↔פַ, ד↔ר, ח↔ה, ו↔ז, ג↔נ, י↔ו.
- `VISUAL_SIMILARITY_PAIRS_FUTURE` — קבוע חדש מיוצא עם 13 צמדים ויזואליים + JSDoc. מתועד לשימוש עתידי בפיצ'ר "זוגות מכוונים".
- `buildSimilarityMap` משתמשת רק ב-`PHONETIC_SIMILARITY_PAIRS`.
- 9 בדיקות TDD כולל regression סטטיסטי (100 ריצות — לא מופיע צמד צלילי באותו לוח; לא מופיע fallback בלוח נורמלי).
- `docs/similar-letters.md` — נוסף סעיף 9 "תכונות עתידיות" עם תיעוד: צמדים ויזואליים, מצב "זוגות מכוונים", ניקוד מרובה.

**4. Phase 3 — בחירת אותיות פרטנית**

- **הבעיה**: המורה יכול היה רק לבחור קבוצות מאקרו (base/confusing/rafe), לא אותיות פרטניות.
- `src/lib/utils/letters.ts`:
  - `ALL_LETTERS_ALPHABETICAL` — 26 האותיות בסדר א-ב: א,בּ,בַ,ג,ד,ה,ו,ז,ח,ט,י,כּ,כַ,ל,מ,נ,ס,ע,פּ,פַ,צ,ק,ר,שׁ,שׂ,תּ.
  - `DEFAULT_LETTER_IDS` — 26 מזהים (ברירת מחדל = הכל).
  - `getLettersByIds(ids: string[]): LetterCard[]`.
  - `PickBoardOptions`: שדה `groups` הוחלף ב-`selectedLetterIds: string[]`.
  - `pickBoard` משתמש ב-`getLettersByIds` במקום `getLettersForGroups`.
- `src/lib/stores/settings-migration.ts` — פונקציה טהורה `migrateSettings(raw)`. טבלת מיפוי סטטית `GROUP_TO_IDS` (דטרמיניסטי — לא תלוי בקוד `letters.ts`). תומך: v2 עם `activeGroups` → ממיר ל-`selectedLetterIds`; v3 → pass-through; שבור → אובייקט ריק. 5 בדיקות TDD.
- `src/lib/stores/settings.svelte.ts` — `CURRENT_VERSION=3`. שדה `activeGroups` הוחלף ב-`selectedLetterIds`. `load()` קורא ל-`migrateSettings()`. ברירת מחדל = כל 26 האותיות.
- `src/lib/stores/game-state.svelte.ts` — קריאת `pickBoard` עודכנה ל-`selectedLetterIds`.
- `src/routes/_components/LetterSelectionGrid.svelte` — רשת CSS `auto-fill minmax(60px,1fr)` עם כפתורי בחירה לכל אות. כפתורי "סמן הכל" / "נקה הכל" / "ברירת מחדל". אכיפת מינימום 2 אותיות.
- `src/routes/settings/+page.svelte` — הוסרו `toggleGroup`/`isGroupActive` ו-3 ה-toggles של הקבוצות. נוסף `<LetterSelectionGrid>`.
- `src/lib/services/language.ts` — הוסרו 8 מפתחות `group*`. נוספו: `letterSelectionHeader`, `letterSelectionHint`, `selectAllLabel`, `clearAllLabel`, `resetToDefaultLabel`, `minimumLettersHint`.
- 7 בדיקות TDD נוספות (tests 10–16 ב-`letters.test.ts`).

**5. סה"כ בדיקות**

- 40 בדיקות עוברות, 2 דולגות (Svelte 5 + jsdom — מגבלת סביבה).
- קבצי בדיקה: `smoke.test.ts`, `cooldown.test.ts`, `letters.test.ts`, `settings-migration.test.ts`.

#### החלטות ארכיטקטורה

- **צלילי בלבד ב-avoidSimilar**: צמדים צורניים (ד↔ר, ח↔ה וכו') הועברו ל-`VISUAL_SIMILARITY_PAIRS_FUTURE` — מתועדים אך לא פעילים. ההחלטה: בלבול **צלילי** הוא המשמעותי ביותר לתלמידים שלומדים לקרוא; בלבול צורני רלוונטי לשלב מתקדם יותר (ראה `docs/similar-letters.md §9`).
- **migration דטרמיניסטי**: `GROUP_TO_IDS` ב-`settings-migration.ts` מפורש ולא קורא ל-`getLettersForGroups`. כך המיגרציה תישאר נכונה גם אם המאגר ישתנה בעתיד.
- **vitest config עצמאי** (לא `mergeConfig`): `@sveltejs/kit/vite` ב-vitest mode מכניס adapter שמצפה ל-Cloudflare Pages runtime. עם `@sveltejs/vite-plugin-svelte` ישירות — הbuild עובד תקין לבדיקות TS טהורות.
- **`computeCooldownView` כ-deep module**: כל לוגיקת הטיימר (remainingMs, progress, ceil) בפונקציה טהורה ניתנת לבדיקה. ה-component עצמו "טיפש" — רק interval + render.

#### מעקפים ופתרונות

- **`@testing-library/svelte` + Svelte 5 + jsdom**: קריאה ל-`mount()` בסביבת jsdom נכשלת עם `lifecycle_function_unavailable`. המעקף: `test.skip` על 2 בדיקות הרכיב. הלוגיקה הטהורה מכוסה ב-100%. בדיקות e2e ויזואליות — דרך linux-gui browser (לא CI).
- **vitest@3 במקום @2**: `vitest@2` מביא `vite@5`; `@sveltejs/vite-plugin-svelte@6` דורש `server.environments` שנוסף רק ב-`vite@6`. `vitest@3` מגיע עם `vite@6` ופותר את הבעיה.

---

## 2026-05-12 15:15

### תיקוני TTS, מודל סבב חדש (boards/questions), ודפלוי ל-Cloudflare Pages

איטרציה שנייה אחרי הגרסה הראשונית — תיקון באג סינכרון משמעותי ב-ProgressWidget, החלפת מודל ה-"turn" של booster-kit במודל מקומי דו-ממדי (לוחות × שאלות בלוח), תיקון בעיית הגייה ב-TTS, ופרסום ל-Cloudflare Pages.

#### מה בוצע?

**1. תיקון סינכרון ProgressWidget (איטרציה ראשונה)**

- באג: `winsSinceLastReward++` רץ בכל לחיצה נכונה, אבל בדיקת הפרס רצה רק כשהלוח התרוקן. התוצאה — ProgressWidget הציג `1/1`, `2/1`, `3/1` תוך כדי משחק, בלי שהפרס מופעל.
- תיקון ראשון: הזזה של `winsSinceLastReward++` ל-`handleBoardCompleted()` (turn = לוח שלם, תואם passcode-practice ו-lotto-game).

**2. מודל סבב חדש: boards × questions (איטרציה שנייה — לבקשת המשתמש)**

- הוספו שתי הגדרות חדשות ב-`settings.svelte.ts`:
  - `questionsPerBoard` (0–12, 0 = כל הכרטיסים) — כמה שאלות לשאול בלוח לפני שהוא מתחלף.
  - `boardsPerSet` (1–10) — כמה לוחות התלמיד צריך להשלים לפני פרס.
- הוספו getters נגזרים:
  - `totalCellsInGrid` — `gridSize.rows × gridSize.cols`.
  - `effectiveQuestionsPerBoard` — אם `questionsPerBoard=0` אז `totalCellsInGrid`, אחרת `min(questionsPerBoard, totalCellsInGrid)`.
  - `totalQuestionsPerSet` — `effectiveQuestionsPerBoard × max(1, boardsPerSet)`.
- שכתוב כולל של `game-state.svelte.ts`:
  - 3 מונים חדשים: `correctInCurrentSet`, `boardsCompletedInSet`, `questionsAnsweredInBoard` (במקום `winsSinceLastReward`).
  - `startBoard()` שולף `effectiveQuestionsPerBoard` כרטיסים אקראיים מהלוח לתור.
  - `handleCorrect()` מקדם את `correctInCurrentSet` ו-`score` יחד עם כל לחיצה נכונה.
  - `handleBoardCompleted()` מקדם את `boardsCompletedInSet`, ומפעיל פרס כשמגיע ל-`settings.boardsPerSet`.
- ProgressWidget מציג עכשיו `correctInCurrentSet / totalQuestionsPerSet` — מעודכן בכל לחיצה נכונה.

**3. הסרת תלות ב-`turnsPerReward` של booster-kit**

- ה-kit חושף `boosterService.config.turnsPerReward`, אבל אנחנו מנהלים את הסבב באופן עצמאי.
- ב-`+page.svelte` הסרנו את הקריאה ל-`config.turnsPerReward`; `progressMax = settings.totalQuestionsPerSet`.
- ב-settings page הסתרנו את ההגדרה `#turnsPerVideo` של ה-kit עם `:global(div:has(> #turnsPerVideo)) { display: none }` כדי שלא יבלבל את המשתמש.

**4. סקציית "סך השאלות לפרס" במסך ההגדרות**

- חישוב חי: `boardsPerSet × effectiveQuestionsPerBoard`.
- תצוגה צהובה/כתומה מסכמת כדי שהמשתמש יראה את ההשפעה של ה-sliders.

**5. דפלוי ל-Cloudflare Pages**

- יצירת פרויקט Pages: `bun x wrangler pages project create find-letter-game --production-branch=main`.
- הדפלוי הראשון יצא ל-branch dev (אוטומטית לפי git branch); הדפלוי השני עבר ל-branch main עם `--branch=main --commit-dirty=true`.
- ה-URL הקבוע: **https://find-letter-game.pages.dev**.

**6. תיקון הגייה ב-TTS**

- באג שזיהה המשתמש: `חָה` נשמע כמו "הָ" (ח' נבלעת), `טָה` נשמע כמו "הָ" (ט' נבלעת). זה קרה ב-ElevenLabs `eleven_v3` עבור עברית.
- תהליך אבחון:
  - הורדנו 20 קבצי אודיו (כל ה-`speak` הקיימים) מ-CDN של הפרוקסי.
  - שלחנו ל-Gemini CLI (`gemini-3-flash-preview`) לתמלול אובייקטיבי עם הוראה ברורה להתעלם משם הקובץ.
  - Gemini אישר: כל ה-`speak` שמסתיים ב-`ה` בעייתי באותיות גרוניות; כל ה-`speak` שמסתיים ב-`א` (או בלי ה') תקין.
- תיקון: החלפת `ה` בסוף ה-`speak` של כל 26 הכרטיסים ב-`א`:
  - `בָּה` → `בָּא`, `חָה` → `חָא`, `טָה` → `טָא`, `הָה` → `הָא` וכו'.
- אימות חוזר מול Gemini אחרי השינוי: 16/16 אותיות נקראות נכון (Gemini זיהה את העיצור הראשון נכון בכולן).
- דפלוי ל-prod עם ה-`speak` החדש.

#### החלטות ארכיטקטורה

- **turn = לוח שלם ולא לחיצה בודדת**: כדי לתאום את הסמנטיקה של booster-kit (turnsPerReward) ושאר המשחקים. גם נראה הגיוני יותר מבחינת ה-flow של המשחק.
- **המודל החדש הוא דו-ממדי**: `boardsPerSet × questionsPerBoard`. נותן למורה גמישות מקסימלית — אפשר להגדיר "3 לוחות עם 5 שאלות כל אחד" = 15 תשובות לפרס, או "1 לוח שלם" = 12 תשובות לפרס, וכו'.
- **המשחק לא תלוי ב-`turnsPerReward` של ה-kit**: ההגדרות שלנו מנצחות כי הן מותאמות לדומיין הספציפי של המשחק (אותיות). booster-kit נשאר אחראי רק על *סוג* החיזוק (וידאו/אפליקציה/אתר), לא על *תדירותו*.
- **הזרמת `correctInCurrentSet` ל-ProgressWidget בכל לחיצה**: מאפשר למשתמש לראות התקדמות חיה במקום שהפס "יקפוץ" רק אחרי כל לוח. חוויה הרבה יותר מתגמלת לתלמיד.
- **שימוש ב-Gemini כ-"שופט" אובייקטיבי ל-TTS**: במקום להאזין ידנית לכל אופציה ולנחש מה נשמע נכון, שלחנו את הקבצים ל-Gemini Vision/Audio לתמלול. ניתוח אובייקטיבי שעוצב אצלי כתב את התוצאה. אומת מול הדיווחים של המשתמש.
- **`ה` → `א` בסוף ה-speak**: שני התווים הם אם-קריאה שלא נשמעת בעברית מודרנית; ההבדל בצליל זניח. אבל `א` בסוף לא "טורף" את העיצור הראשון כפי ש-`ה` עושה במודל. ההסבר המלא נוסף כהערה ב-`letters.ts`.

#### מעקפים ופתרונות

- **אופטימיזציית cache R2**: כשהחלפנו את ה-`speak` (`חָה`→`חָא`), ה-hash של כל קובץ השתנה. הקאש הישן נשאר ב-R2 אבל לא נקרא יותר. בעתיד אפשר לרוץ cleanup, אבל זה לא דחוף.
- **`bun x wrangler pages` deploys ל-branch הנוכחי**: אם ה-git branch הוא `dev`, wrangler יחשוב שזה הסביבה — לא production. הפתרון: `--branch=main` במפורש בפקודת ה-deploy, או החלפת `git checkout main` לפני.
- **רימון על linux-gui חוסם את `*.tuns.sh`**: בזמן בדיקה, סינון האינטרנט "רימון" חסם את ה-preview URL ב-linux-gui container. הפתרון: ביצענו את הבדיקות מול **prod** (`find-letter-game.pages.dev`) שלא חסום.
- **Svelte CSS לא תומך ב-`:global(...)` באמצע סלקטור**: ניסיון ראשון `.booster-wrap :global(#turnsPerVideo) ~ *` נכשל ב-build. הפתרון: `:has` באותו רמה — `.booster-wrap :global(div:has(> #turnsPerVideo)) { display: none }`.
- **Gemini Pro quota exhausted**: כשניסינו עם `-m pro` (gemini-3-pro-preview) קיבלנו `QUOTA_EXHAUSTED` עם reset של 11 שעות. עברנו ל-`gemini-3-flash-preview` שהיה 100% פנוי — והוא הצליח לבצע את התמלול בצורה מספקת.

---

## 2026-05-07 11:36

### גרסה ראשונית מלאה — מהקמה ועד מנגנון משחק עם תור, דמיון, ועונש

תהליך פיתוח רציף בתוך שיחה אחת — החל מהקמת המבנה הבסיסי על המונורפו, דרך הוספת TTS חי דרך פרוקסי AAC, מצב preview/dev עם מנהרות, אינטגרציית learn-booster-kit, מסך הגדרות מלא, ועד שדרוג מנגנון המשחק לתור על הלוח כולו עם מניעת אותיות דומות ומנגנון עונש cooldown.

#### מה בוצע?

**1. הקמת מבנה האפליקציה (איטרציה 1)**

- `apps/find-letter-game/` נוסף למונורפו על בסיס תבנית של `passcode-practice` (SvelteKit + adapter-cloudflare + Tailwind v4).
- מבנה תיקיות: `src/lib/{stores,utils,services,assets}`, `src/routes/_components`, `static`.
- קבצי תצורה: `package.json` (תלוי ב-`learn-booster-kit`), `svelte.config.js`, `tsconfig.json`, `vite.config.ts` (`envDir: "../../"`), `wrangler.jsonc`.
- `app.html` עם `dir="rtl"` ו-favicon SVG inline (כדי להימנע מ-404 על favicon.png חסר).

**2. ליבת המשחק — גרסה ראשונה**

- `letters.ts` — מאגר 21 אותיות עבריות עם פתח (`LETTERS_PATAH`), כולל `id`, `display` (אות+ניקוד), `speak` (טקסט להקראה).
- `settings.svelte.ts` — store עם persistence ב-localStorage: `gridSize`, `voiceEnabled`, `autoSpeakOnNewRound`.
- `game-state.svelte.ts` — state machine: IDLE → PLAYING → SUCCESS/WRONG_SHAKE → לוח חדש בכל לחיצה נכונה.
- `tts.ts` ראשוני — Web Speech API עם Fully Kiosk fallback, בלי proxy.
- קומפוננטות: `Board.svelte`, `LetterCard.svelte`, `HeaderBar.svelte` (כפתור "השמע שוב" + "משחק חדש" + בורר גודל לוח 2x3/3x3/3x4/4x4 + ניקוד).
- אנימציות: shake (טעות), pop-success, מסך ברכה זמני אחרי הצלחה.
- שילוב במסך הראשי `apps/main` — נוסף ל-`defaults.ts` ו-`language.ts` תחת קטגוריית `reading`, accent rose, אייקון `בַּ`.

**3. תיקון מבנה לוח שגולש מהמסך**

- בעיית `aspect-ratio: 1/1` + `width: 100%` ב-LetterCard גרמה לכך שלוח 4x4 חורג מגובה ה-viewport.
- שוכתב `Board.svelte` עם `ResizeObserver` שמודד את הקונטיינר ומחשב `cellSize = min(cellW, cellH)`.
- הגריד מקבל מידות מפורשות בפיקסלים (`grid-template-columns/rows: repeat(N, cellSize px)`).
- הפונט באות עבר ל-`60cqh` (container query height) במקום `clamp(...vw...)`.
- הפונקציה `gridDims()` נוספה ל-settings (`'ROWSxCOLS'` → `{rows, cols}`).

**4. מנהרות tuns.sh — dev + preview**

- מנהרה ראשונה (dev): `ssh -R find-letter:80:localhost:5179 tuns.sh http` → https://musicode-find-letter.nue.tuns.sh.
- שני שרתי vite במקביל: `bun run dev --port 5179` ו-`bun run preview --port 5180`.
- מנהרה שנייה (preview): `ssh -R find-letter-preview:80:localhost:5180` → https://musicode-find-letter-preview.nue.tuns.sh.
- שתי המנהרות מוחזקות ב-background processes עם keep-alive (`ServerAliveInterval=30`).

**5. שילוב TTS דרך פרוקסי AAC Board**

- זוהה הפרוקסי הקיים: `https://aac-proxy.aybritman.workers.dev` (חושף `POST /v1/tts` ו-`GET /v1/tts/:hash`).
- נוסף `idb-keyval` ל-deps לצורך cache מקומי.
- שכתוב `tts.ts`: שליחת בקשה לפרוקסי, hash דטרמיניסטי זהה ל-AAC (16 hex על SHA-256 של `provider|voiceId|modelId|text`), ניגון ה-blob, fallback ל-Web Speech.
- Cache דו-שכבתי: IndexedDB מקומי (`find-letter-tts-cache`) + R2 בצד הפרוקסי.
- `.env` במונורפו (envDir): `VITE_PROXY_URL=https://aac-proxy.aybritman.workers.dev`.
- מעבר מ-Gemini (3 בקשות/דקה ב-free tier) ל-ElevenLabs (Sarah, eleven_v3) אחרי שהתברר ש-Gemini נחסם מהר עם 21 אותיות חדשות.
- בעיית SSR ב-localStorage תוקנה: `typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'`.

**6. דיבוג בקונסול**

- כל `startBoard()`/`advanceToNextTarget()` מדפיס לקונסול:
  ```
  [find-letter] round N: target = "..." (id=..., speak="...", remaining=K/total)
  ```
- בלי זה אי אפשר לדעת לאיזה כרטיס ללחוץ בבדיקות אוטומטיות עם playwright-cli.

**7. אינטגרציית learn-booster-kit**

- צלילים נטענים מ-Cloudflare R2 CDN המשותף (`static.tzlev.ovh/shared/sounds/`) — בלי קבצים בינאריים ב-Git.
- נתיב הבסיס דרך `VITE_STATIC_BASE_URL` ב-`.env` של המונורפו.
- `playWin = playSuccess` (שני הצלילים זהים בלוטו, אז משתמשים באותו קובץ).
- מודול `sound.ts` — מנגן MP3/WAV אמיתיים (לפי project-rules: בלי Oscillators).
- ב-`+layout.svelte`: `boosterService.init()` ב-mount + `<BoosterContainer />` כ-overlay.
- ב-`+page.svelte`: `<ProgressWidget orientation="vertical">` בצד הלוח (`absolute top-4 left-4`) — אנכי כמו ב-passcode-practice ולא בתוך ה-header (תיקון מאיטרציה קודמת).
- ב-`game-state.svelte.ts`: מונה `winsSinceLastReward`, סטטוס `REWARD`, `triggerReward()` אסינכרוני שמופעל כשהמונה מגיע ל-`turnsPerReward`.
- `app.css` — הוספת `@source "../../../../packages/learn-booster-kit"` כדי ש-Tailwind יסרוק את הקלאסים של ה-kit.

**8. מסך הגדרות מלא**

- `/settings/+page.svelte` כעמוד מלא, מוגן ב-`AdminGate` (סדרת לחיצות במקום סיסמה).
- כפתור גלגל-שיניים ב-HeaderBar עטוף ב-AdminGate שעם unlock קורא ל-`goto('/settings')`.
- שלוש סקציות:
  - **הגדרות משחק** — gridSize, voiceEnabled, autoSpeakOnNewRound, avoidSimilar, cooldownMs (slider 0–5s), boosterEnabled.
  - **הגדרות TTS** — `tts-settings.svelte.ts` store נפרד; provider (elevenlabs/gemini), voice (נטען דינמית מ-`GET /v1/voices/:provider`), model, וכפתור "בדוק קול".
  - **קבוצות אותיות** — 3 toggles. מוגן: חייב להישאר לפחות אחד.
  - **הגדרות חיזוקים** — `<Settings>` של booster-kit (turnsPerReward, סוג חיזוק, סרטונים).
- `voices.ts` — שירות שליפת קולות מהפרוקסי + cache בזיכרון; `MODELS_BY_PROVIDER` מקודד-קשיח כי הפרוקסי לא חושף endpoint למודלים.

**9. מאגר אותיות מורחב + קבוצות + צמדי דמיון**

- שכתוב `letters.ts` לפי `docs/similar-letters.md`:
  - `base` — 21 אותיות בסיסיות עם פתח.
  - `confusing` — שׂ (שין שמאלית), ע — מייצרים צמדים צליליים חדשים.
  - `rafe` — בַ, כַ, פַ עם הקראה לפי הצליל הרפה (ב→וָה, כ→חָה, פ→פָה).
- כל אות מתויגת `group: LetterGroup`.
- מבנה `SIMILARITY_PAIRS` עם 13 צמדים — צליליים, צורניים, ודגוש/רפה.
- פונקציה `areSimilar(idA, idB)` עם `SIMILARITY_MAP` (Map דו-כיווני).

**10. שאלה על כל הלוח לפני לוח חדש**

- ב-`game-state.svelte.ts` נוסף תור `remainingTargets` של כל הכרטיסים בלוח, מעורבב ב-Fisher-Yates.
- כל לחיצה נכונה → `advanceToNextTarget()` שמושך את הבא בתור.
- כשהתור מתרוקן → `handleBoardCompleted()`: בודק אם הגיע פרס; אם כן — חיזוק ואז לוח חדש; אחרת — לוח חדש מיד.
- שינוי שם: `startRound()` → `startBoard()`.

**11. בחירת לוח שעומד באילוץ הדמיון**

- `pickBoard(opts)` מנסה עד 50 פעמים: shuffle של ה-pool + מעבר חמדני, מוסיף כרטיס רק אם אינו דומה לאחד הנבחרים.
- אם אף ניסיון לא הצליח (אילוץ חזק מדי) — fallback בטוח שמשלים את הלוח ללא האילוץ + `console.warn` לדיבוג.

**12. מנגנון עונש (cooldown) על טעות**

- בלחיצה שגויה: `status='COOLDOWN'`, `cooldownUntilTs = Date.now() + cooldownMs`.
- כל הלחיצות חסומות במהלך העונש (`if (this.isOnCooldown) return`).
- ה-target **נשאר זהה** אחרי העונש — לא מועבר target חדש; חזרה ל-`PLAYING`.
- ספירה לאחור ויזואלית: `cooldown-pill` בראש אזור המשחק עם איקון שעון (SVG) ומספר שניות, מעודכן ב-`$effect` כל 100ms עם אנימציית pulse.
- ניתן לכוון מ-0 עד 5 שניות (slider) במסך ההגדרות. ברירת מחדל: 2s.

#### החלטות ארכיטקטורה

- **אדפטציה ל-passcode-practice ולא ל-lotto-game**: passcode-practice פשוט יותר (אין קונטיינטר providers, settings מינימליים) ומתאים יותר לאופי המשחק שלנו.
- **TTS דרך פרוקסי AAC ולא לבד**: ה-AAC כבר חושף proxy עם credentials מוגדרים, R2 cache, ושני providers (Gemini + ElevenLabs). שיכפול שלהם היה בזבוז זמן ומשאבים.
- **ElevenLabs במקום Gemini כברירת מחדל**: מכסה החינם של Gemini (3 בקשות/דקה) מספיקה רק לתחילת המשחק; ElevenLabs יותר נדיב ומאפשר חוויה רציפה.
- **קוד דטרמיניסטי של hash זהה ל-AAC**: בכוונה ננעלים על אותו אלגוריתם (16 hex של SHA-256 על `provider|voiceId|modelId|text`) כדי שה-cache ב-R2 יהיה משותף — אם ה-AAC כבר סינתז את הטקסט "בָּה", אין צורך לסנתז שוב.
- **שאלה על כל הלוח לפני לוח חדש**: בחרנו במנגנון תור על ה-board הנוכחי במקום `pickTarget` בכל סיבוב, כדי להעמיק את האינטראקציה של התלמיד עם אותו set אותיות. זה גם מקטין משמעותית את עומס ה-TTS — 12 הקראות → 1 לוח חדש במקום 12 לוחות חדשים.
- **`SIMILARITY_PAIRS` כמבנה נפרד מהקבוצות**: צמדי הדמיון עצמאיים מהקבוצות הפעילות. כל צמד פעיל רק אם שתי האותיות שלו זמינות בקבוצות הפעילות. כך אפשר להפעיל/לכבות קבוצות בלי "לשבור" את האילוץ.
- **50 ניסיונות + fallback**: אלגוריתם חמדני נטו עלול להיכשל יותר מדי במצבים בהם הקבוצות מצומצמות וגודל הלוח גדול. 50 ניסיונות עם shuffle שונה בכל פעם נותנים סיכוי גבוה למצוא לוח תקין; ה-fallback מבטיח שהמשחק לעולם לא נתקע.
- **target נשאר אחרי cooldown**: בניגוד ל-passcode-practice שמאפס לחלוטין אחרי טעות, אצלנו ה-target נשאר — התלמיד צריך למצוא **בדיוק** את האות שנשאל עליה, לא לחפש אות אחרת. זה תואם את מטרת הלמידה.
- **ProgressWidget בצד ולא ב-header**: כמו במשחקים האחרים (passcode-practice). יושב `absolute top-4 left-4` בתוך אזור המשחק, ב-orientation אנכי, ולא נמלא את ה-header.
- **`ResizeObserver` במקום aspect-ratio + media queries**: container queries (`60cqh`) על האות + מדידה דינמית של הקונטיינר נותנים לוח שתמיד יושב במסך, לא משנה איזה viewport.

#### מעקפים ופתרונות

- **`localStorage.getItem is not a function` ב-SSR**: למרות ש-`globalThis.localStorage` מוגדר ב-SvelteKit SSR, הוא לא תקין. תיקנו עם בדיקה כפולה: `typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'`.
- **Vite preview קורס בזמן build**: כשעושים `bun run build` בעוד `vite preview` רץ, הקבצים מוחלפים על הדיסק תוך כדי קריאה והשרת קורס. הפתרון: לעצור את ה-preview, build, ואז להפעיל מחדש את ה-preview. הזרימה הסטנדרטית: `terminate(preview) && build && start(preview)`.
- **`BoosterService not initialized` ב-HeaderBar**: ה-Layout קורא ל-`init()` אסינכרונית, וה-HeaderBar (ב-mount) ניסה מיד לקרוא ל-`config.subscribe()`. הפתרון: כל קומפוננטה שצריכה את ה-config עושה `await boosterService.init()` בעצמה (init הוא idempotent — אחרי הפעם הראשונה הוא מחזיר מיד).
- **`Window.fully` הוצהר פעמיים**: ה-package fully-kiosk-js (transitive של booster-kit) כבר מצהיר על `Window.fully`. הסרנו את ההצהרה הכפולה ב-`tts.ts` והשתמשנו ב-cast מקומי במקום.
- **Tailwind לא מזהה קלאסים של booster-kit**: בלי `@source "../../../../packages/learn-booster-kit"` ב-app.css, ה-ProgressWidget מאבד את כל הסטיילים שלו. הוספנו את ההפניה (כמו ב-passcode-practice).
- **emoji לא נראה בצילומי linux-gui**: ⏳ הופיע כריבוע ריק. החלפנו ל-SVG inline שעובד בכל מקום.
- **favicon 404**: לא רצינו להוסיף קובץ סטטי בשביל אייקון אחד. השתמשנו ב-data URL עם SVG inline שמכיל את האות `בַּ`.
- **"כ דגושה" קשה להבחין מ"כ רפה" בפונט David**: הנקודה הקטנה (דגש) פחות בולטת בפונטי serif. כרגע משאירים — בעתיד אפשר לשקול הגדלה ויזואלית של הדגש או החלפת פונט.
- **`gridDims` נוסף לפני שהיה ברור שצריך rows + cols**: התחלנו עם `gridColumns()` בלבד; כשהוצרכנו גם rows (לחישוב cellSize ב-ResizeObserver), הוספנו `gridDims()` ושמרנו על `gridColumns/gridRows` כ-wrappers דקים.
- **קבצי mp3/wav מוחרגים ב-`.gitignore`**: במקום `git add -f`, אימצנו את התשתית הקיימת — R2 bucket `tzlev-static` שמשמש את jigsaw-puzzle-game ו-wordys-game. הצלילים `success.mp3` ו-`error.wav` כבר היו תחת `shared/sounds/` (משותפים לכל המשחקים), אז רק הצבענו אליהם דרך URL ב-`.env`. `win.mp3` של lotto-game היה זהה ל-`success.mp3` (אותו MD5), אז במקום להעלות שכפול ל-CDN, מיפינו `playWin = playSuccess`.

#### תשתית

- **Tunnels**: שתי מנהרות tuns.sh דרך `~/.ssh/pico` — `find-letter` (dev:5179) ו-`find-letter-preview` (preview:5180).
- **Background processes**: 4 רצים בו-זמנית (vite dev, vite preview, ssh dev tunnel, ssh preview tunnel).
- **רישום במשחקי הלמידה**: `apps/main/src/lib/defaults.ts` ו-`language.ts` תחת `reading`/rose/`בַּ`.
- **בדיקות**: באמצעות `playwright-cli` ב-linux-gui container — צילומי מסך + console logs לוודא שהזרימה תקינה.

---

## 2026-05-17

### פאזה 2 — תמיכה בעיצור (none vowel) + UI בחירת ניקוד

#### מה בוצע?

**1. תשתית טיפוסים — `Letter.speakChar` + עדכון `makePair`**

- הוסף שדה `speakChar?: string` ל-`Letter` interface ב-`data/letters.ts`.
  שלוש הרפות בלבד קיבלו ערך: `va_rafe.speakChar='ו'`, `cha_rafe.speakChar='ח'`, `fa_rafe.speakChar='F'`.
- `makePair` עודכן: `speakBase = letter.speakChar ?? letter.char`. עבור none vowel: `speak = speakBase + 'ְ'`.
  - `va_rafe__none.speak = 'וְ'` → שיתוף עם V.mp3 (ו)
  - `cha_rafe__none.speak = 'חְ'` → שיתוף עם Ch.mp3 (ח)
  - `fa_rafe__none.speak = 'Fְ'` → F.mp3 חדש (Latin F — נפרד מ-P.mp3!)

**2. ייצור MP3 — 19 קבצים ייחודיים לעיצור**

- 19 קבצי MP3 נוצרו דרך ElevenLabs API (Sarah/eleven_v3) — דרך הפרוקסי AAC ודרך OneCLI ישיר.
- הועלו ל-R2 (`tzlev-static/shared/tts/find-letter/`): B, G, D, H, V, Z, Ch, T, Y, K, L, M, N, S, P, Tz, R, Sh, F.
- **שיתופי קבצים**: q→K.mp3 (ק=כּ), tav→T.mp3 (ת=ט), va_rafe→V.mp3, cha_rafe→Ch.mp3, sin→Sh.mp3.
- `TTS_FILES` ב-`utils/letters.ts` עודכן עם 21 entries חדשים לעיצור.

**TTS — איכות לא מספקת (follow-up נדרש)**

כל 19 קבצי העיצור מנגנים הברה עם תנועה (`be`, `ge`, `de`) במקום עיצור טהור (`b`, `g`, `d`).
זו בעיה מבנית של eleven_v3/Sarah — ניסויים עם תעתיק לטיני, audio tags של ElevenLabs v3,
ו-Hebrew shva (דרך proxy AAC ודרך OneCLI ישיר) לא הצליחו להפיק עיצור עירום.

- **19 קבצים הועלו ל-R2 כפי שהם** — פונקציונלי אך לא איכותי (`be`-style).
- **גרוניות (א, ע) לא הועלו** — 11 variants ב-`tts-review/variants/` לעיון עתידי.
  `pair<a/aa, none>` יפלו ל-Web Speech fallback. מקובל בינתיים.
- **Follow-up**: לחקור טכניקות חדשות — קול אחר, מודל אחר, edit ידני של MP3 לחתוך תנועה, ייצור ממקור אחר.

**3. שמות ניקוד ב-language.ts**

נוספו: `vowelSelectionHeader`, `vowelSelectionHint`, `minimumVowelsHint`, `vowelNamePatah`, `vowelNameNone`.

**4. VowelSelectionGrid.svelte — component חדש**

- `src/routes/_components/VowelSelectionGrid.svelte` — API דומה ל-`LetterSelectionGrid`.
- Props: `selectedCodes: VowelCode[]`, `onChange: (next: VowelCode[]) => void`.
- כפתורים: סמן הכל / נקה הכל / ברירת מחדל (פתח).
- ולידציה: מינימום 1 ניקוד — מציג `minimumVowelsHint` אם 0 נבחרו.

**5. שילוב ב-settings/+page.svelte**

Section חדש "ניקוד להצגה" אחרי "אותיות להצגה" ולפני "הגדרות חיזוקים".

**6. בדיקות**

- טסט #22 חדש: `כל speak של עיצור (none) לאותיות לא-גרוניות ממופה ב-TTS_FILES`.
- גרוניות (a, aa) מסוננות בכוונה עם TODO comment.
- עודכן טסט pair.test.ts: `b__none.speak = 'בְ'` (char, לא displayChar).
- **73 tests ירוקים** בקבצי logic (letters.test.ts + pair.test.ts).

**7. Screenshots (Sub-phase 2.6)**

- `/tmp/find-letter-phase-2/settings-vowel2.png` — section "ניקוד להצגה" עם פתח + עיצור
- `/tmp/find-letter-phase-2/game-consonant.png` — לוח עיצור מובייל (390×844)
- `/tmp/find-letter-phase-2/game-consonant-desktop.png` — לוח עיצור דסקטופ (1280×800)
- `/tmp/find-letter-phase-2/game-mixed.png` — לוח מעורב פתח+עיצור

#### החלטות ארכיטקטורה

- **`speakBase = letter.speakChar ?? letter.char`**: הדרך הנקייה להפריד "מה מוצג" מ"מה נשמע" עבור הרפות. רק 3 אותיות קיבלו `speakChar`; לשאר `char` מספיק.
- **שיתוף קבצי TTS בין ניקודים**: ק שיתף עם כּ, ת שיתף עם ט — עקביות עם סיבוב 1. ס+שׂ שיתפו עם S.mp3 (patah), אבל שׁ+שׂ עיצור שיתפו Sh.mp3 (כי char='ש' לשניהם — ידוע limitation).
- **גרוניות + עיצור → Web Speech fallback**: במקום לחסום את הצירוף לגמרי, ה-TTS ייפול ל-Web Speech. UI מציג את הכרטיסים תקין — הצליל בלבד חסר. סביר עבור phase 2.
- **OneCLI ישיר למול proxy AAC**: כאשר ה-proxy AAC מחזיר 0 bytes (ElevenLabs דוחה את ה-speak text), קריאה ישירה דרך OneCLI `voice-acp` agent עבדה עבור חלק מהאותיות (ג, מ, ט, ס, ז, שׁ, כּ, קּ).

#### מעקפים ופתרונות

- **ElevenLabs מחזיר 0 bytes לשווא נח** (`גְ`, `זְ`, `כְּ`, `קְ`, `שְׁ`, `מְ`, `סְ`, `טְ`): בעיה ידועה — ה-API דוחה מחרוזות עם שווא נח בלי תנועה. מעקף: הוספת `[Israeli accent]` tag או תעתיק לטיני.
- **Gemini CLI 400 "invalid argument" אחרי קריאות רבות**: ניתוח קובצי audio דרך `gemini -p "..." @file.mp3` נכשל אחרי מספר קריאות ברצף. מעקף: המשתמש האזין בעצמו דרך HTML player שנוצר ב-`/tmp/find-letter-consonants.html`.
- **`$state.snapshot` על fa_rafe.speakChar**: הוספת `speakChar: 'F'` ל-`$state` object ב-letters.ts נמנעה — speakChar הוא שדה רגיל ב-interface, לא ב-reactive state. אין בעיה.

#### תשתית

---

## 2026-05-18 — Phase 3: הוספת 10 הניקודים הנותרים (data only)

**Slice:** `phase-3-remaining-vowels` | **Base commit:** `9d2269d`

### מה בוצע?

**1. הרחבת `src/lib/data/vowels.ts` ל-12 ניקודים**

הוספת 10 entries חדשים בסדר פדגוגי: kamatz, hirik, segol, tzere, holam, shuruk, kubutz, shva, hataf-patah, hataf-segol.

כל entry כולל `mark` (Unicode combining char), `speakSuffix` (לבניית `speak` דינמי), ו-`displayName` מ-`language.ts`.

שימוש ב-`import { language }` ישירות ב-vowels.ts לשמות — לא hardcoded.

**Unicode שורוק:** `mark = '\u05D5\u05BC'` — שני chars (ו + דגש). מאומת בtest שאורך הוא 2.

**2. הרחבת `src/lib/services/language.ts`**

הוספת 10 שמות ניקוד בעברית: vowelNameKamatz, vowelNameHirik, vowelNameSegol, vowelNameTzere, vowelNameHolam, vowelNameShuruk, vowelNameKubutz, vowelNameShva, vowelNameHatafPatah, vowelNameHatafSegol.

**3. תיקון `VowelSelectionGrid.svelte`**

הוסרה פונקציית `vowelDisplayName(code)` שהכילה switch ישן (רק patah+none). הוחלפה ב-`vowel.displayName` ישירות — `Vowel` כבר מכיל את השם.

**4. עדכון tests**

- `vowels.test.ts`: עודכן ל-12 ניקודים (במקום 2). בדיקות mark, speakSuffix, displayName לכל ניקוד חדש. בדיקת Unicode שורוק (2 chars).
- `pair.test.ts`: הוספת tests לשורוק — `makePair(b, shuruk).display`, `.speak`.
- `letters.test.ts` (#22): עודכן לסנן רק `PAIRS_WITH_MP3 = ['patah', 'none']` — הניקודים החדשים יפלו ל-Web Speech fallback.

### הליך TDD

- Sub-phase 3.1+3.3: RED (tests אדומים) → GREEN (קוד) → REFACTOR.
- Sub-phase 3.2: `none` (typecheck תפס breakage ב-VowelSelectionGrid).
- Sub-phase 3.4: `integration` (עדכון test #22 אחרי קוד).

### תוצאות

- `bun run check`: 0 errors, 10 warnings (warnings קיימים מ-learn-booster-kit, לא בסקופ).
- `bun test` (כל קבצי tests פרט ל-settings.regression): 130 pass, 0 fail (ה-fail ב-settings.regression קיים גם ב-base commit — בעיית `rune_outside_svelte` unrelated).
- `VowelSelectionGrid` יציג אוטומטית 12 כפתורים (קורא `ALL_VOWELS`).
- צירופים חדשים יפלו ל-Web Speech fallback — אין MP3, זה מתוכנן.

### לא בוצע (out of scope)

- ייצור MP3 לניקודים החדשים — בעבודה נפרדת עתידית.
- שינוי ב-`makePair`, `generateDeck`, `isValidCombination`.
- סופיות (פאזה 4).

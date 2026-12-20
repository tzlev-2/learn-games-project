# יומן פיתוח (Walkthrough)

## 2026-12-20 17:23 IST

### מנוע הערכה מסתגלת וגבול האחסון

[ליבת ההערכה](../packages/learning-engine/src/index.ts) מקבלת תוכנית, זרע ערבוב ופעולות. היא משחזרת מצב, בוחרת משימה ומפיקה דוח ללא גישה לדפדפן, לשעון או למסד הנתונים. [תוכנית הקריאה](../packages/learning-engine/src/reading.ts) משמשת את [הנגן במשחק האותיות](../apps/find-letter-game/src/routes/assessment/+page.svelte). לשחזור מדויק יש לשמר את התוכן ואת כללי הבחירה של `he-reading-v1` בעת הוספת גרסה עתידית.

[סכמת האירועים הראשונה](../packages/learning-engine/src/schemas/v1.ts) נכתבת ליומן גרסה 4 תחת `reading-baseline`. הטרקר מאפשר חזרה למפגש עם מזהה האירוע האחרון הצפוי. אם לשונית אחרת הקדימה את השמירה, הפעולה נדחית. הפעלה והשהיה של המעקב נפרדות ממשחק האותיות.

[מתאם השרת](../packages/learning-engine/server/repository.ts) נבדק ב־Bun מול SQLite. השרת העתידי יספק את הארגון והתלמיד לאחר בדיקת הרשאות. `load` מחזיר את האירועים לפי סדר השמירה. `append` מקבל מספר אירועים צפוי ואירוע, בודק שחזור מלא בעסקה, מאפשר שליחה חוזרת זהה ומחזיר `conflict` לגרסה מתחרה. אין שירות רשת או סנכרון פעיל. לפני חיבור לענן יש להגדיר זהות תלמיד חוצת מכשירים, גישת צוות, מדיניות מחיקה ושמירה, ותור סנכרון שאינו תלוי בחלון המקומי של אלף אירועים.

## 2026-12-20 16:27 IST

### דוח הקלדה ב־Wordys

הקיט מאפשר למשחק להציג פירוט למפגש שנבחר באמצעות `eventDetails`. חישוב השורות נשאר פונקציה טהורה ב־`learning-evaluators`. [סכמת ההקלדה](../packages/learning-evaluators/src/schemas/typing-v4.ts) מרחיבה את סוגי האירועים במסמך גרסה 4. היסטוריה קודמת נשארת קריאה, ללא שחזור הקלדות שלא נמדדו. [כללי התיעוד והסינון](../apps/wordys-game/docs/walkthrough.md).

## 2026-12-20 16:12 IST — מעקב בשמונת משחקי הפורטל

למשחקי האותיות והלוטו נוספו Wordys, מיון כרטיסים, רכבת החיבור, תרגול קוד, קריאה מהירה ופאזל גרסה 2. בהגדרות המשחק בוחרים פרופיל, פותחים את "מעקב למידה" ומפעילים אותו במפורש. בקריאה מהירה ובפאזל משתמשים ב"בחירת תלמיד למעקב" ומזינים כינוי ייחודי ללא פרטים מזהים. הבחירה נשמרת בלשונית. בסיום עבודה עם תלמיד בוחרים "סיום בחירה". כדי לחזור לדוח משתמשים באותו כינוי ובאותו דפדפן.

הדוחות מקומיים ונפרדים לפי פעילות. הכינוי אינו מנגנון הזדהות. אירועי הפעילויות החדשות מוגדרים בסכמות נוספות תחת גרסת מסמך 4. אין שינוי למבנה היומן או לפורמטים קודמים. כללי המדידה מתועדים ביומן של כל משחק.

## 2026-12-20 13:33 IST

### גרסאות ומיגרציות של היסטוריית הלמידה

נוסף [ארכיון סכמות](../packages/learning-core/src/schemas/README.md) לגרסאות 1–4. מנגנון טהור מזהה את הפורמטים הישנים ללא מספר גרסה ומאמת כל מעבר. הקיט קורא שוב את הרשומה בתוך עסקת העדכון, בודק את האירועים מול המעריך ומונע דריסה או איפוס של מידע פגום וגרסאות עתידיות. מפתחות האחסון נשמרו. בדפדפן מבודד נבדקו שלוש דוגמאות ישנות, רשומה עתידית ואירוע פגום.

## 2026-12-20 13:19 IST

### אירועים, מדידות ויעדים במשחקים

נוסף יומן אירועים טהור עם ספים לפרופיל ונוספה חבילת `learning-evaluators` למעריכי הפעילויות. `learning-kit` שומר את האירועים מקומית ומציג את סדר הביצוע והעמידה ביעדים. ממשק השאלות וההיסטוריה הקיימת נשמרו. [מדריך השילוב](../packages/learning-kit/README.md) כולל דוגמה והרצת מסך עצמאי עם סלט, פסנתר, ניווט מדומה וסימולציית ג׳ינג׳ים.

במחזק ג׳ינג׳ים חוברה התצפית לאות הקיים לאחר בדיקות האתחול. על פרופיל ההגדרות והמשחק להתאים. גם בדיקת הטיפוסים מבחינה עכשיו בין הגדרות ברירת מחדל לבין הגדרות לאחר טעינת נתוני הסביבה. הבדיקות נערכו עם נתונים מדומים, ללא הפעלה באתר החי.

## 2026-12-20 11:59 IST

### ערכת למידה עצמאית לשני משחקים ולנגינת רצף

הליבה הטהורה מפוצלת למודל, מדדים, חזרה והשוואת רצפים. [ערכת השילוב](../packages/learning-kit/README.md) מספקת שירות פר־פרופיל, אחסון מתחלף ורכיבי Svelte. הקיט והליבה נבדקו ונבנו בעותק שמכיל רק את שתי חבילות הלמידה. במסך הפסנתר העצמאי אפשר לבדוק דיוק תווים, תזמון ומשך בנפרד. אין תלות בקיט המחזקים.

## 2026-12-19 13:50 IST

### מעקב ותרגול חוזר בחבילה עצמאית

נוספה חבילת העבודה `learning-core`. החבילה מקבלת נתונים מוכנים ומחזירה היסטוריה, סיכום ותוכנית חזרה. אין בה תלות במשחק, ב־Svelte, באחסון, בשעון או בהגרלה. בדיקות הליבה רצות בפקודה `bun test packages/learning-core/test`. היישום הראשון מתועד ביומן של [איפה האות?](../apps/find-letter-game/docs/walkthrough.md).

## 2026-12-03 21:18 IST — יישור בועת נעילת ההגדרות של Wordys בתוך המסך

נוסף ל-AdminGate המאפיין האופציונלי `tooltipAlign`, ברירת מחדל `start`, עם יישור תואם לחץ. SettingsButton של Wordys מעביר אותו, ורק המעטפת השמאלית במסכים שאינם המשחק מבקשת `end`. GameHeader וכל יתר הצרכנים נשארים בברירת המחדל. התזמון, גודל הבועה, מראה הכפתור והמשחק לא שונו.

הבסיס למדידה הוא dev6dfb29d: ב-Fully בועת RTL הרחיבה scrollWidth מ-1280 ל-1408 והזיזה את הכפתור מ-x16 ל-x144, ולכן רצף בקואורדינטה קבועה החטיא. התיקון ממוקד בכיוון הבועה, ללא הסתרת overflow כללית. נוספו שש בדיקות mount ליישור הבועה והחץ, לרצף המושהה התקין ולדחיית לחיצות מהירות בשני היישורים. jsdom אינו מממש Web Animations, ולכן רק מעבר fade מדומה כפי שכבר נהוג בבדיקות הקיט; מחוות הפתיחה וה-DOM אמיתיים.

אימות טורי עם nice10 ועד שני workers: קיט696 עברו,1 skipped ו9todo קיימים; Wordys server158; proxy13; check בקיט, בששת המשחקים ובפורטל ו-tsc בקיט עברו. Svelte MCP נקי בשלושת הרכיבים. ריצת הבדיקה הראשונה נעצרה בהיעדר Web Animations ב-jsdom; לאחר התאמת ה-harness הבדיקות עברו ללא שינוי מוצר נוסף. הבניות והקבלה ב-Fully יירשמו בתיקיית המשימה `wordys-tooltip-fix-20261203`; בעת רשומה זו הן ממתינות. השינוי מאושר ל-dev ולאינטגרציה בלבד, main והייצור נשארים19c55aa.

## 2026-12-03 20:02 IST — כותרת לוח קצרה והפרדת יעדי האינטגרציה

אחרי קבלת ייצור של main19c55aa (HTTP ותוכן בנייה בשבעה מסלולים, Fully23/23), הוכן מועמד נפרד ל-dev בלבד. בכותרת מחזק לוח תקשורת מוצגים השם והטיימר ללא hostname; מחזק אתר רגיל ותיאור ה-iframe נשמרים. כדי לפרוס את השינוי בלי לשנות ייצור, שני hosts האינטגרציה המפורשים מופנים ל-preview של ששת lg-* בענף integration. כל יתר hosts ממשיכים ליעדי הייצור המקוריים.

14 בדיקות embed,13 בדיקות proxy ו-check בקיט, בששת המשחקים ובפורטל עברו ברצף עם nice10 ועד שני workers. MCP מצא אפס issues; ארבע ההצעות זהות לבסיס ועוסקות בחוזי store, הפניית iframe וקבוצת מאזינים שאינה מצב תצוגה. אין שינוי lock, מחרוזות שפה, הגדרות פרופילים, כתובת iframe או טיימר. בניות ו-QA של פריסת האינטגרציה יירשמו בתיקיית המשימה learn-games-production-20261203 וב-status שלה; בעת רשומה זו טרם בוצעו. main וייצור נשארים19c55aa.

## 2026-12-03 15:32 IST — חזרה מטאב התחברות דרך JavaScript של Fully

לפי הכרעת ההורה הוחלף guard פס הטאבים בניהול טאב בקיט בלבד, ללא שינוי הגדרות Fully. פתיחה מתחילה מטאב משחק יחיד, getTabList נבדק כל1.5שניות, שתי דגימות של host היעד (ללא נתיבAccess) מחזירות למשחק, ו-deadline של חמש דקות מנקה את טאב הכניסה. סגירה מבחוץ, pagehide ופירוק רכיב מנקים את הפעולה; אין פעולות מקבילות או סגירת טאב זר. קריאת URL היא רמז לחזרה ואינה מוכיחה זהות או מוכנות הלוח. מחוץ ל-Fully פתיחת טאב וחזרה רגילות בדפדפן נשמרות.

אחרי חזרה מסך המורה בודק שוב את ההטמעה האנונימית. בתלמיד iframe נבנה מחדש לאחר AdminGate וחזרה, בלי איפוס זמן הפרס; סיום פרס מנקה גם את טאב הכניסה. כל המלל ב-language.ts; אין הוראה להפעיל בקרי טאבים. כתובת הלוח נשארת תכונה משותפת של התלמיד, ללא sidecar/ברירת מחדל למשחק.

אימות R8: focused30, קיט688 pass עם1skipped ו9todo קיימים;33/33 משימות, check/tsc/MCP8,13 בניות root/LG/portal ושבע פריסות אינטגרציה עברו עם התאמת39 רשומות קוד. פורטל4bd3b42b; APIחי8/8 בשניorigins;15 כתובות ייצורHTTP200 עםSHA זהה לבסיס. לא שונו בדיקות המשחקים כדי להכשיר שינוי צורה.

ב-Fully1.61.3-emm על10.90.90.9, probe עצמאי אחרי ניתוקinspector ביצע30 פעימות מטאב0 בעודAccess בטאב1, סגר וחזר. nativeR15 עבר33/33: הפניה מדומה עלhost אחר וחזרה ל-host הלוח, סגירה ומיקוד אוטומטיים ובדיקתAPI נוספת; סגירה מבחוץ; מחזק תלמיד מסתיים ומנקה טאב;2פרופילים×2משחקים ללא הגדרה חוזרת;0pageerrors. nativeR16 עבר7/7 לאחר308319ms ללאinspector: טאבAccess נעלם לפני החיבור מחדש, טאב משחק יחיד ממוקד ובדיקתAPI חדשה אחרי חמש דקות. שני הסבבים שיחזרו אחסון והחזירו פורטלpages.dev בטאב1. showTabs=false, showTabCloseButtons=true, swipeTabs=false ו-enableBackButton=false נשמרו.

כל15 תמונותR15 ושלושR16 נפתחו בפועל; הראיות עולות ל-Drive, לא לריפו. אין זהות מורשיתAccess ולכן הצלחת כניסה אמיתית אינה נבדקת: ההפניה המדומה מסומנת במפורש; דףAccess אמיתי שימש לבדיקתdeadline ללא הזנת חשבון. אין טענת תוכן לוח מאומת/שמיעה/iPad. R1 של probe נכשל בקריטריון visibilityState שאינו תואם native-tab; R2 משתמש ב-currentTabIndex. בדיקתUI אחת תיקנה reference ל-DOM שהתפרק אחריrecheck, ללא דלתת מוצר. ההיסטוריה נשמרה בדוח.

השער הישן להפעלתshowTabs בוטל ואסור; קבלת ניהול הטאב הושלמה במסלול הקוד שאושר. main70a07cb, הייצור, AAC/Access/DNS ו10.90.90.18 לא השתנו. ראיות: משימתlearn-games-board-booster-20261203, REPORT.md, native/qa-r15-managed-login.json ו-qa-r16-managed-deadline.json.

## 2026-12-03 14:44 IST — מניעת לולאת שמירה אחרי מיגרציית פרופיל

אבחון סבבי Fully R11/R13 מצא ש-SettingsForm השתמש ב-JSON.stringify להשוואת קונפיגים. מיגרציית v3→v4 מוסיפה boardUrl בסוף האובייקט, בעוד פענוח השמירה מחזיר את אותם ערכים בסדר ברירת המחדל. בשל ההבדל בסדר, autosave שמר שוב ושוב ו-saveProfile ב-while לא סיים לפני החלפת תלמיד או יציאה מההגדרות. בדיקה מוגבלת בזמן שחזרה3 שמירות במקום1, ללא צורך להיכנס ללולאה האינסופית בבדיקה.

configsEqual משתמש כעת ב-settingsEqual המבני שכבר קיים בקיט. אותה בדיקת מיגרציה שומרת פעם אחת, מנקה את הטיוטה ומחליפה לתלמיד הבא. אין שינוי בערכים, בכמות הפרופילים או במקור האמת. תיקון חיווי ההתחברות שנוסף קודם נשמר: autosave לא מאפס הנחיית בקרי Fully ואינו מאפשר טאב שני; שינוי כתובת או recheck ידני מתחילים ניסיון חדש.

אימות R7:33/33 משימות עברו, קיט674 pass עם1 skipped ו9 todo קיימים; check/tsc/MCP8 נקיים,13 בניות root/LG/portal, כל יחידות ששת המשחקים ו-Wordys client14. שבע פריסות האינטגרציה עברו עם source/build parity; פורטל ec05cba7. API חי8/8 בשני origins עבר.

Fully R14 על10.90.90.9 עבר29/29 תבחינים פונקציונליים: לוח חסר מדולג ללא iframe; שתי כתובות הוזנו פעם אחת לשני פרופילים ב-Passcode והתקבלו ללא עריכה גם בלוטו, כולל src אמיתי ו-reload. מחוות AdminGate, guard מורה/תלמיד, opt-in לפרוטוקול וסיום הטיימר עברו;0 page errors, האחסון המקורי שוחזר ופורטל pages.dev חזר לטאב1. כל11 צילומי הסיום נפתחו בפועל. תמונות ה-iframe מציגות את חסימת Access ללא התחברות, ואינן ראיית תוכן לוח טעון; הסטים סינתטיים לבדיקת ניתוב. אין טענת iPad/שמיעה בחומרה/פיקסלים זהים.

לכן לולאת השמירה והקבלה2×2 נסגרו. overall native נשארfalse במכוון עד קבלה חיובית של דרך החזרה מטאב התחברות. המדידה העדכנית היא showTabs=false ו-showTabCloseButtons=true; נדרש אישור לשינוי זמני של showTabs בלבד במכשיר המעבדה, בדיקת סגירה ב-UI ושחזורfalse. לא נכתבו הגדרות מכשיר, לא בוצע restart ידני, ואין FF ל-dev/platform עד הקבלה. main70a07cb, הייצור, AAC/Access/DNS ו10.90.90.18 לא השתנו. פרטי ההיסטוריה והשחזורים ב-REPORT.md וב-native/qa-r14-shared-profile.json של המשימה.

## 2026-12-03 13:53 IST — לוח התקשורת שייך לתלמיד בכל המשחקים

לפי הכרעת ההורה הוסר המודל הניסיוני של מסמך נלווה לכל משחק. כתובת הלוח נשמרת כעת ב-`profile.boosterConfig.booster.boardUrl`, במקור האמת המשותף לכל המשחקים באותו origin ובכותב הפרופיל הקיים. אין ברירת מחדל למשחק, אין מפתח אחסון נוסף, ואין קשר למתג ההיקף של הגדרות המשחק. מאתחלי ששת המשחקים חזרו ל-`boosterService.init()` ללא מזהה משחק. `siteUrl` שמור בנפרד ואינו נדרס.

פרופיל ללא כתובת מקבל במסך המורה את ההודעה "לא הוגדר לוח לתלמיד זה". במחזק board נבחר דילוג שקט עם `reason: skipped`, לפני בקשה/iframe/טיימר. BoosterConfig v4 ממגר במפורש v1/v2/v3 תוך שימור siteUrl ודגלי הפרוטוקול; מעטפת profiles נשארת v3. אין ניחוש כתובת מתוך מסמכי משחק היסטוריים ואין מחיקתם.

בדיקת Fully הראשונה של המודל החדש חשפה ש-recheck בעקבות autosave מאפס את הנחיית בקרי הטאבים ואת מניעת הפתיחה הכפולה. שתי בדיקות ממשק חדשות נכשלו לפני התיקון ועברו אחריו. חיווי ניסיון הכניסה מתאפס כעת רק בכתובת/endpoint חדשים או בבדיקה חוזרת ידנית; שמירת אותה כתובת אינה מאפסת אותו. אין שינוי הגדרות מכשיר מהאתר.

המטריצה העדכנית עברה33/33 משימות ברצף עם nice10, עד2 workers: קיט673 pass,1 skipped,9 todo קיימים; check/tsc/MCP8 ללא issues; check ושתי בניות בכל ששת המשחקים ובניית הפורטל; יחידות passcode6/find-letter56/lotto141/sort-cards13/train36/Wordys158 server ו14 client; proxy11 ו-API30. הכשל היחיד בסבב המלא הראשון היה ציפיית גרסה3 בבדיקת אמינות, שעודכנה ל4 עם בדיקת boardUrl ריק. אין שינוי ציפיות של בדיקות משחקים.

הקוד נפרס שוב לאינטגרציה בלבד, עם source/build parity. בדיקת Fully2×2 מתבצעת על הפריסה החדשה; תוצאתה מתועדת בדוח המשימה לאחר השלמתה. קבלת מסלול החזרה החיובי מטאב עדיין דורשת אישור תצורה במכשיר המעבדה. אין FF ל-dev/platform עד הקבלה; main70a07cb, הייצור, AAC/Access ו10.90.90.18 לא משתנים. ההיסטוריה הקודמת להלן מתארת את המועמד שבוטל, ואינה המודל הנוכחי.

מצב native לפני קומיט המודל המשותף: R8 חשף את באג autosave שתוקן ונבדק אדום/ירוק; R9 נעצר בפקודת wake לפני כתיבת נתונים, ו-R10 בגלילה נפרדת של ההרנס לכפתור שהתחלף בזמן recheck. R11 אימת את הנחיית בקרי Fully ואת iframe A, אך נתקע בהחלפת פרופיל; logcat תיעד renderer crash code5 ו-onRenderProcessGone, ו-Fully התאושש מעצמו. לא בוצע restart ידני. לאחר ההתאוששות האחסון המקורי שוחזר במדויק והוחזר פורטל pages.dev בטאב1 (`native/r11-storage-recovery.json`). אין עדיין PASS של שני פרופילים בשני משחקים; אין טענה שהוכחה סיבת הקריסה מעבר לאירוע WebView המתועד. אבחון והשוואה נמשכים לפני FF.

## 2026-12-03 12:53 IST — מחזק לוח תקשורת ובדיקת הטמעה

נוסף סוג board עם כתובת כללית למשחק ודריסה לפי פרופיל בתוך defineGameSettings הקיים. ששת מאתחלי המחזק מוסרים gameId; הכתובת האפקטיבית נלכדת ל-snapshot של הפרס ואינה דורסת siteUrl שמור. BoosterConfig v3 ממגר v1/v2 עם expectReady=false ו-timeout8000ms; מעטפת profiles נשארה v3. אין שינוי בתוכן או במכונת המשחקים.

בפורטל נוסף GET /api/embed-check: HTTPS ציבורי בלבד, עד5 הפניות, עד5 שניות, ללא עוגיות לקוח/גוף תגובה; Access/כניסה, CSP frame-ancestors ו-XFO מפוענחים מול origin הבקשה. מסך המורה מציג אזהרה בלבד, התחברות ובדיקה חוזרת; אתר חסום אינו מקבל קישור התחברות. בבנייה העצמאית אין בדיקת API.

פרוטוקול המוכן מתועד ב-docs/embed-protocol.md: payload מסוג lg-embed-ready/version1, origin מדויק ו-window של frame פעיל. כבוי כברירת מחדל. רק opt-in מפורש ו-timeout מציגים הודעת תלמיד; AdminGate אמיתי קודם לפעולת ההתחברות והפרס מסתיים בטיימר הקיים. אין שינוי ב-AAC-board או ב-Access.

אימות טורי nice10, עד2 workers:33/33 משימות עברו. קיט667 pass,1 skipped,9 todo קיימים; יחידות passcode6/find-letter56/lotto141/sort-cards13/train36/Wordys158; Wordys client14; proxy11 ו-API30. check ו-tsc בקיט, check ושתי בניות בכל ששת המשחקים ו-check/proxy/build בפורטל עברו. לפורטל תצורת בנייה אחת —13 פלטים בסך הכול. MCP בשמונה רכיבים:0 issues; הצעות IO וחוזי store מתועדות.

בבדיקת האינטגרציה הראשונה API8/8 בשני origins עבר; Google429 הוחלף ב-GitHub שחוסם ב-CSP. Fully10.90.90.9 אימת כתובות iframe שונות לשני פרופילים, ירושה ו-reload, AdminGate וסיום12s. אין טענת כניסה שהושלמה, לוח אמיתי טעון, iPad או שמיעה. נמדד חסם החזרה מטאב: פס טאבים מוסתר, Back יוצא ל-launcher ו-swipe לא מחליף טאבים. לכן נוסף guard בקריאה בלבד של showTabs/showTabCloseButtons: בלי בקרי סגירה זמינים לא נפתח טאב ומוצגת הוראה למורה. הקוד אינו משנה הגדרות מכשיר. קבלת מסלול החזרה החיובי ממתינה לאישור ההורה לתצורת המעבדה. אין FF ל-dev/platform עד הקבלה; main70a07cb והייצור אינם משתנים.

עדכון אחרי פריסת ה-guard: `native/qa-r7.json` עבר20/20 תבחיני הפונקציונליות וההגנה, עם0 page errors, שתי כתובות iframe שונות וסיום12.501s. התחברות במסך מורה ובמסך תלמיד אחרי AdminGate אינה פותחת טאב כשהבקרים מוסתרים, והוראה למורה נראית בצילום. שמונת צילומי הסבב נפתחו בפועל; צילום הגדרות ראשוני חתוך לפני ההודעה, וצילום teacher-navigation-required הוא הראיה המלאה. iframe של Access ללא כניסה נחסם כצפוי; אין טענת לוח טעון. API חי אחרי הפריסה העדכנית עבר8/8 בשני origins, ו-15 חתימות HTML ייצור נשארו זהות. overall native נשארfalse במכוון עד קבלה חיובית של פתיחה/סגירה ב-UI לאחר אישור תצורת Fully; אין FF.

ראיות: /home/user/projects/orchestrator-tasks/learn-games-board-booster-20261203 — REPORT.md, artifacts/validation.json, source-candidate.json, api-live-r3.json ו-native/qa-r7.json. היסטוריית הרנס נשמרה ונבדלת מתוצאת המוצר; ה-guard נבדק ב-native אחרי הפריסה העדכנית; בדיקת החזרה החיובית נשארה בשער. profiles אינם מסתנכרנים בין origins או מכשירים. הצילומים מיועדים ל-Drive, ללא מדיה בריפו.


## 2026-12-03 01:23 IST — שילוב תיקוני Wordys בענף הפלטפורמה

מוזגו עבודות `7097ff5` (כולל 29.11) על בסיס `dev` ‏`4d81556`, תוך שימור profiles v3, הגדרות כלליות ודריסות פרופיל, `defineGameSettings`, מסך `/settings` של הקיט והפניית `/admin/settings`. מפתח המראה והטופס הפרטי לא הוחזרו. שתי היסטוריות היומן נשמרות בהמשך כרשומות של ענפי המקור.

- שמירת המחזק מחזירה Result ואינה טוענת סרטונים. החלפת מקור/תיקייה מנקה `video.videos`; בדיקת וידאו נפרדת ומבטלת תשובות ישנות. הודעת המדיה "הסרטונים לא נטענו. שגיאה: …" נפרדת מחיווי השמירה, שמבחין בין validation, conflict ו־storage.
- הועברו בדיקת expected raw לפני כתיבה, גיבוי raw לפני מיגרציה, שמירת קלט פגום/עתידי ללא דריסה ופיצוי IO. לא הועברו loader/writer מקבילים לפרופילים v2 ולמפתח המראה. שחזור מלא בממשק, טרנזקציה לכל פעולות CRUD ונעילה אטומית חוצת טאבים נשארו כחוב; אין טענת crash atomicity. חוזה dev של טיוטת הגדרות משחק בזיכרון אחרי כשל נשמר.
- TTS שנקטע מחזיר `cancelled` ואינו מוצג כשגיאת משחק. תיקון האימות מנע כפל cancel באותו מנוע, בלי שינוי בדיקת הרכבת המקורית. ערכי DEV החסרים ב־Bun מנורמלים ל־boolean, בלי שינוי ציפיות sort-cards.
- נשמרו `hideTurnsPerReward`, חזרה לפורטל במסך מורה בלבד, שמות פרופילים בעברית ו־overlay לפי `screen.height`. `ProgressWidget` המשותף נשאר מ־dev; תיאור variant compact בהיסטוריה להלן הוא גרסת ביניים, ו־Wordys משתמש ב־RewardProgress ייעודי.

אימות רציף עם nice, לכל היותר 2 workers ביחידה ו־worker אחד ב־Playwright: מטריצה32/32; קיט647 עברו (1 skipped ו־9 todo קיימים); יחידות המשחקים passcode6/find-letter56/lotto141/sort-cards13/train36/Wordys158; client14; proxy11. check ושתי בניות בכל ששת המשחקים ובניית פורטל עברו; לפורטל תצורת בנייה אחת. אחרי תיקון CSS מקומי לטופס Wordys צר (398→390px) עברו שוב check ושתי הבניות. E2E: ‏62/66 בתוצאת הריצה המלאה והמעקב הממוקד; 4 כשלים רק בתרחישי הבסיס המותרים (מתג1, מספרי1, staff CRUD×2). ציפיות הניווט והפריסה נשמרו; selectors הותאמו ל־SVG, לפקד combobox ולכתיבה המושהית של מסך dev.

נפרסו רק ששת lg-* והפורטל בענף integration. Fully אמיתי ב־10.90.90.9: ‏14/14 — Drive200; שמירה ללא בקשה חדשה; Drive403 מבוקר עם הודעת מדיה נפרדת וערכים שנשמרו אחרי reload; חזרה לפורטל בטאב1; משחק2 מילים ופס0→1→2/3; בקשות אותיות ושבח `?v=danit-2`; תמונה מעל מילה לאורך ללא גלילה. חמש תמונות נפתחו בפועל. localStorage והסיבוב שוחזרו; אין טענת שמיעה בחומרה. 15 כתובות ייצור נשארו זהות ל־S0 ולפני הפריסה. `main` נשאר `70a07cb`; אין פריסת ייצור.

ראיות מפורטות: `/home/user/projects/orchestrator-tasks/wordys-merge-into-dev-20261202/` — `artifacts/validation.json`, `validation-mobile.json`, `e2e-disposition.json`, `deployment.json`, `native/qa.json`, `native/visual-review.json`, `production-after.json`. קוד המועמד קפוא ב־`source-candidate.json`; רשומה זו היא תיעוד post-QA.


## רשומות מענף תיקוני Wordys — היסטוריית המיזוג


מסמך זה מתעד שינויים **חוצי פרויקטים** ותשתית כללית במונוריפו.

לתיעוד ספציפי של כל פרויקט, ראה את קובץ `docs/walkthrough.md` בתוך תיקיית הפרויקט.

---

## 2026-12-02 20:32 — הקיט: שמירת הגדרות בלי טעינת סרטונים, וקטיעת הקראה אינה כשל

- `config-manager.ts`: `updateConfigResult` כבר לא טוען סרטונים לפני שמירה. כשל Drive חסם עד עכשיו כל שמירה, גם של "כל כמה מילים", והוצג כ"לא ניתן לשמור". החלפת מקור או תיקייה מאפסת את רשימת הסרטונים השמורה; המחזק והנגן טוענים אותה כשהם מופעלים, כפי שכבר עשו. `preparePreviewConfigResult` (תצוגה מקדימה) עדיין טוען.
- `tts.ts`: אירוע `interrupted`/`canceled` של הדפדפן מוחזר כ־`cancelled` ולא כ־`playback`.
- חל על כל המשחקים שמשתמשים בקיט. בדיקת ההתנגשות בזמן טעינת מדיה הוחלפה בבדיקה שהשמירה מסתיימת לפני כתיבת פרופיל מאוחרת, כי אין יותר חלון טעינה. נוספו בדיקות לשמירה כש־Drive מחזיר 403 ולקטיעת הקראה. פרטי Wordys ביומן האפליקציה.

## 2026-12-02 17:09 — Wordys והקיט: מסגרת משחק והתקדמות בפס העליון

- Wordys משתמש ב־`GameShell` וב־`HeaderBar` המשותפים למסך בעל תקציב גובה מוגדר: ניווט והתקדמות בפס, תרגול גמיש ומקלדת עברית בתחתית. `fitWordLayout` מחשב קוביות ריבועיות מתוך השטח הפנוי; הפרטים ורשת בדיקות הקבלה ביומן Wordys.
- לקיט נוסף `ProgressWidget variant="compact"` ללא שינוי של ברירת המחדל. בדיקת רכיב בצרכן מכסה את שתי התצוגות; check של שתי החבילות, 113 בדיקות Wordys ו־520 בדיקות קיט עברו. תוצאות אימות המסך הסופי מצורפות ביומן האפליקציה.
- אין מיזוג או פריסה קבועה; התוצר נבדק בתצוגה הזמנית ובנתוני QA מבודדים. אין שינוי בממשק הצוות או במדיניות הסשן/המחזק.

## 2026-11-29 17:46 — נחתם אימות מימוש Wordys והקיט

- הושלמו תיקוני רצף המשחק, סף המחזק, התוכן וההגדרות ב-`learn-games-project` לפי המדיניות המאושרת. Wordys: 104 יחידה/דפדפן, 22 production E2E ו-14 זרימות עם מנועי השמע והמחזק המקוריים; קיט: 520 יחידה (1 skipped ו-9 todo קיימים) ו-47 בדיקות UI. בדיקות check בחבילות שהשתנו ובניית Wordys עברו. חתימות 41 מקורות Svelte הסופיים תואמות לבדיקת MCP ללא issues.
- פריסת הממשק: 259 מקרי משחק ו-42 admin בשבע מידות; 126 צילומי viewport בממדים מדויקים נבדקו חזותית. שבע בדיקות סיום כיסו שלוש פעולות וצריכת יתרה ידנית פעם אחת. במלאי 112 כרטיסים נמצאו 43 תמונות CDN מפוענחות ו-69 חסרות; CONTENT-01 מותן בלבד. לא נוצרו או הועלו נכסים.
- נבדק שימוש ממשי ב-find-letter, lotto, sort-cards, train-addition, passcode, jigsaw v2 ו-kit-test-screen: הגדרות, מקור מחזק מקומי וחזרה; בחירת Provider נשמרה בצרכניו. jigsaw בדק גרירה שהזיזה חתיכה ותצוגת מחזק לדוגמה; לא הורכב פאזל שלם. מגבלות הבסיס מתועדות בנפרד: 6 שגיאות Fully types בכל גרסת jigsaw, ו-unhandled init בטסט train הקיים.
- מאמת Cursor עצמאי סקר את המקור הסופי `fc2dc2f`, הריץ 47 UI ובדק Wordys עם 404 ואז retry ל-200: אירוע playing מפוענח, שני request IDs בלבד, null בסיום וללא זכאות כפולה. שגיאות רתמה מוקדמות נשמרו ותוקנו; ההכרעה מבוססת על פעולות ומדידות שהושלמו.
- הדוח המלא, מפת 24 הממצאים, A01–A12 והוראות שחזור הנתונים נמצאים ב-`orchestrator-tasks/wordys-fix-20261129/IMPLEMENTATION-REPORT.md` מחוץ לריפו. סוכני הביצוע והמאמת נסגרו לאחר אימות; עצי העבודה שלהם, שרתי QA ופרופיל Chrome פרטי נוקו. עץ המתזמר והארכיונים נשמרו למסירה. לא בוצעו מיזוג, פריסה, שינוי מכשירים או בדיקת Fully, Drive חי ואיכות TTS.


## 2026-11-29 17:36 — בידוד אירועי וידאו בין בקשות לאותו מקור

- רגרסיית DOM הראתה ש-`playing` מאלמנט בקשה A יכול היה להתחיל timer ולדווח הצלחה לבקשה B שהשתמשה באותו URL. `VideoMain` מצלם כעת בעלות source/revision/request עם המקור שנטען, וה-dialog נוצר מחדש רק עבור בעלות מקור חדשה. callbacks וטעינות אסינכרוניות נבדקים מול הבעלות העדכנית.
- `VideoDialog` מסנן event של אלמנט או בעלות ישנים, גם ב-playing/waiting/ended ובתוצאת play מאוחרת. decode/load/error של המקור התקף ממשיכים לעבוד לפני show; רק אירועי הפעלה וטיימר דורשים visible. אין שינוי חתימת השירות או מדיניות משך הפרס.
- בדיקת הרגרסיה החדשה הפעילה וידאו אמיתי בלחיצה, החליפה A→B באותו URL ואז הזריקה אירועים לאלמנט הישן ומיד אחרי hide. היא נכשלה לפני התיקון ועוברת אחריו; כל47 בדיקות ה-UI,520 בדיקות הקיט,Wordys104 ו-check/build המשולבים עברו. Svelte MCP: שני הרכיבים הסופיים ללא issues. הריצה הראשונה של התיקון תפסה timeout במקום media ב-decode נסתר; ה-guard תוקן וה-oracle המקורי נשמר.


## 2026-11-29 17:18 — ריכוז תווי המקלדת ואימות viewport סופי

- סדר התווים של המקלדת המלאה הועבר מ-`input-model.ts` ל-`language.game.keyboardCharacters`, ללא שינוי תווים או סדר. הליבה נשארת ללא IO.
- תרחישי production עם Audio/TTS המקוריים עברו14/14, כולל ספים1/2/3, pause ושמירת זכאות אחרי כשל→תיקון מקור→retry. בדיקת lifecycle נפרדת לאתר מקומי עברה duration/סגירה→פירוק→ניווט, ללא pageerror ובלי iframe נוסף. T-01 נשאר תצפית נפרדת ממפת24.
- מטריצת259 משחק ו-42 admin עברה בשבע מידות. fixture96×96 גלוי ומפוענח נבדק ב-admin. צילומי viewport בממדים מדויקים נפתחו לעין, כולל ראש/אמצע/סוף במסכים הנגללים; צילומי fullPage קודמים שסבלו מקיצוץ scrollbar נשמרו כראיה היסטורית בלבד. מילים סינתטיות במטריצת פריסה אינן הוכחת התאמה סמנטית של תמונות.
- 22 production E2E עברו שוב על build משולב. הביקורת העצמאית עוד משלימה שימוש jigsaw/showcase ותרחיש פרס; הדוח החיצוני של המשימה הוא מקור תוצאות המסירה.


## 2026-11-29 17:07

### Wordys: ליבת session ותוכן עקבי על חוזי הקיט

- הוחלפו ניהול תור וקלט מקומיים בליבה טהורה עם מופעים, נעילה לפני IO ופקודות במעטפת root. יתרת הצלחות, סף הקיט, רמז, pause ו-retry פועלים לפי המדיניות המאושרת. תוכן והגדרות עוברים schemas ומסלולי שמירה עם תוצאות כשל מפורשות.
- תיקוני תמונה חסרה, עריכת CDN/IDB, בעלות URLs, ניווט ושחזור, labels ו-RTL מפורטים ביומן Wordys. נוספה תלות ArkType ישירה עם lock תואם; לא נוסף engine או Result מקביל.
- האינטגרציה עברה Wordys check, 104 בדיקות יחידה/דפדפן, 22 production E2E ו-build. משחק בפועל בחמשת הצרכנים find-letter/lotto/sort-cards/train-addition/passcode בדק מחזק אתר אחד, חזרה, שער Enter ועריכת מקור; כולם עברו לאחר תיקון מועמד Proxy בקיט, ובשני צרכני Provider נשמרה הבחירה.
- מלאי Wordys נבדק מול CDN: 43/112 תמונות מפוענחות ו-69 חסרות, ללא עוגייה או מחיקת תוכן; ההשלמה הגרפית נפרדת. בדיקות הפריסה הסופיות והביקורת העצמאית בתהליך; מגבלות בסיס מאומתות: 6 שגיאות Fully types בכל גרסת jigsaw, ו-unhandled init בטסט train הקיים. אין שינוי קוד במשחקים אלה.

---

## 2026-11-29 17:04

### אמינות חוזי הקיט: הגדרות, תוצאות מדיה ושער ניהול

#### מה בוצע?

- נוסף מסלול Result אמיתי לאחסון קונפיג, שמע, טעינת וידאו ומחזק בשירות הקיים. APIs הוותיקים נשמרו כמתאמים; schema מחזק v2 מאמת סף שלם ומשך תקף, ומיגרציות/פרופילים/import מגבים raw לפני שינוי שמצריך migration או repair. כשל כתיבה אינו מפרסם מועמד, ופיצוי נכשל מדווח במפורש.
- בקשת מחזק מצלמת קונפיג ומזהה; הנגנים מאמתים בעלות מקור ואירועים, preview override נשמר, ו-hide מפרק iframe כדי למנוע טעינה מוסתרת נוספת. הועבר native disabled, ושער הניהול משתמש במיקוד הילד הטבעי גם ב-Enter וב-Space.
- `kit-test-screen` כולל בדיקות וידאו מקומי, כשלי decode, בעלות blob/בקשה, HTTP אמיתי עבור טעינות iframe, כפתורים ושער. ה-fixture לשרת פעיל רק ב-serve. אין שינויי פריסה.
- רגרסיית משחקים בפועל חשפה מועמד Svelte Proxy שנדחה ב-clone; המיזוג הפרטי תוקן ונבדק בלי לשנות את חוזה `deepMerge` או את משחקי הצרכנים.

#### בדיקות ומגבלות

קיט: 520 בדיקות עברו (1 skipped ו-9 todo קיימים); kit-test-screen: 46 בדיקות דפדפן עברו. בדיקת Svelte MCP הרשמית לא העלתה issues במקורות Svelte המשולבים. תוצאות הצרכנים ובדיקות Wordys נרשמות ברשומת האינטגרציה ובדוח `orchestrator-tasks/wordys-fix-20261129/IMPLEMENTATION-REPORT.md` מחוץ לריפו. מכשיר Fully, Drive חי ואיכות TTS דורשים אימות נפרד לפני שחרור.

---

## 2026-11-25 11:56

### כפתור ההגדרות אחיד בכל המשחקים — `IconButton variant="floating"`

אבי ראה בתצוגה המקדימה שכפתור ההגדרות נראה אחרת בכל משחק: אפור על עיגול בהיר ב"איפה האות?", סגול עם צל בלוטו, ולבן על עיגול כהה במשחקים עם הפס העליון הכהה. הגלגל עצמו כבר היה אותו `SettingsIcon`. ההבדל הגיע מה-theme של כל משחק ומעיצוב פרטי בלוטו וב-Wordy's. גם ב-`dev` הכפתור לא היה אחיד: ארבעה מימושים שונים.

#### מה בוצע?

- **קיט** — ל-`IconButton` נוסף `variant="floating"`: עיגול לבן חצי-שקוף, blur, צל, אייקון `slate-600`. המראה קבוע ולא תלוי ב-theme, ונלקח מהכפתור הצף של Wordy's (`wd-float-btn`).
- **משחקים** — כפתור ההגדרות ב-find-letter (מסך פתיחה ומסך משחק), בלוטו, בתרגול סיסמה, במיון כרטיסים, ברכבת החיבור וב-Wordy's עבר ל-`floating`, עם אייקון בגודל 22. כפתור ה"בית" שליד ההגדרות בפס העליון של תרגול סיסמה, מיון כרטיסים ורכבת החיבור עבר גם הוא, כדי ששני הכפתורים בפס ייראו אותו דבר.
- **נמחקו** העיצובים הפרטיים `lotto-settings-button` (לוטו) ו-`wd-float-btn` (Wordy's).
- **בדיקה** — `apps/kit-test-screen/src/lib/primitives/IconButton.svelte.test.ts`: מקרה ל-`floating`.

#### בדיקות

- `bun run check` — 0 שגיאות בקיט, בשישת המשחקים וב-`kit-test-screen`.
- build של ששת המשחקים עבר; צילום הפינה העליונה במשחקים — הכפתור זהה בכולם.
- בדיקת ה-browser החדשה **לא רצה**: הדפדפן של Playwright (`chromium_headless_shell-1208`) לא מותקן במכונה.

---

## 2026-11-20 15:10

### קיט: theme "lotto" — הלוטו על קומפוננטות ה-shell

- `packages/learn-booster-kit/src/ui/theme/themes/lotto.css` — theme חדש שממופה מצבעי הלוטו (אינדיגו/סגול, ירוק ל"המשך", גופן המערכת). radius נשאר 4/8/16px — מה שהמשחק קיבל לפניו — כדי שאף `rounded-*` במשחק לא ישתנה.
- `styles.css` מייבא אותו; `apps/kit-test-screen` — אפשרות "Lotto" בבורר.
- הלוטו (`app.html`: `data-theme="lotto"`) עובר ל-`GameShell` / `HeaderBar` / `ScoreBadge` / `IconButton` / `Button` — פירוט ב-`apps/lotto-game/docs/walkthrough.md`.

---

## 2026-11-20 14:35

### שלבים 3-4 בתכנית הפלטפורמה — Provider משותף "אותיות וניקוד", find-letter והלוטו עליו

"תוכן אחד, כמה משחקים": המאגר של find-letter (אותיות, ניקוד, צירופים, דמיון, מיפוי TTS) יצא מהמשחק ל-Provider משותף בקיט, ושני משחקים צורכים אותו.

#### מה בוצע?

- **קיט** — `src/content/providers/hebrew-letters/` (subpath `learn-booster-kit/content/hebrew-letters`): `hebrewLettersProvider`, צירים `letters` (26, מינימום 2) × `vowels` (10, מינימום 1), deck קרטזי מסונן ב-`isValidCombination`, `getSpeakText`, `areItemsSimilar`, `LetterPairContent`. `AxisSelector` קיבל `enforceMinSelected` / `defaultSelection` (additive). אייקון ייחודי לבורר סוג התוכן.
- **find-letter** — המשחק גנרי מעל ה-Provider; הגדרות v6 (`contentProviderId` + `contentSelections`) רשומות ב-`registerGameSchema` עם מיגרציה (סוגר את §9.1).
- **לוטו** — `hebrew-letters` נרשם כ-Provider רביעי לצד `letters`/`shapes`/`reading`; אין שינוי בצורת ההגדרות השמורות.
- **תיעוד** — `docs/platform-plan.md` §6.4: איפה ה-Provider המשותף יושב ולמה; `packages/learn-booster-kit/docs/content-provider.md` §7.

#### החלטות ארכיטקטורה

- **התוכן המשותף בקיט ולא ב-package נפרד** — בלי תלות חדשה ובלי שינוי lockfile; subpath נפרד שומר את ה-root export נקי. מעבר ל-`packages/content-*` כשיהיו כמה חבילות תוכן.

## 2026-11-19 11:04

### קיט: `wordys` — tokens תצוגה לכותרת מסך הפתיחה

`wordys.css` מגדיר את ה-tokens האופציונליים של `StartScreen`: ‏`--theme-text-heading` כתום
(`#ea580c`, ה-brand-primary), ‏`--theme-font-size-display` ‏`clamp(3.75rem, 10vw, 6rem)` ומשקל 900 —
כמו `text-6xl md:text-8xl font-black text-orange-600` במסך הפתיחה של wordys-game. היום רק
ה-showcase של `kit-test-screen` משתמש ב-`wordys`.

#### בעיה פתוחה שנמדדה — `rounded-sm/md/lg` של Tailwind ממופים ל-radius של ה-theme

`tokens.css` ממפה `--radius-sm/md/lg` ל-`--theme-radius-*`, ולכן כל `rounded-lg` בקוד של
אפליקציה משתנה עם ה-theme. ב-wordys (שייבא את הסגנונות של הקיט בלי `data-theme`)
הערכים היו 4/8/16px של `default`; עם `data-theme="wordys"` הם 12/20/32px והמקשים במקלדת
התעגלו. wordys נועץ את הערכים הקודמים ב-`layout.css` שלו. ב-sort-cards / train-addition /
passcode ה-build השני של Tailwind (דרך `SiteBoosterMain` → `ui/app.css`) דורס בפועל את
`--radius-lg` ל-`.5rem` — כך שגם `Card` של הקיט יוצא שם 8px. שתי הבעיות מפורטות בדוח P5.

---

## 2026-11-19 10:51

### קיט: `slate` — גודל כותרת התצוגה לפי רוחב המסך

`--theme-font-size-display` של `slate` שונה מ-`clamp(3rem, 7vmin, 3.75rem)` ל-`clamp(3rem, 6vw, 3.75rem)`.
במשחקים הכותרת היא `text-5xl md:text-6xl` — תלויה ברוחב, ולכן 60px גם במסך נמוך כמו
1097×685 (עם `vmin` יצא 48px). נמדד בצילומי sort-cards ו-train-addition.

---

## 2026-11-19 10:46

### קיט: תיקונים — header כהה של `slate`, גדלי `CooldownRing`, טיפוס ב-`tts`

- **`slate.css` — ה-header הכהה לא עבד.** הבלוק `[data-theme='slate'] header.lbk-header-bar`
  דרס רק `--theme-*`, אבל ה-utilities (`bg-surface-sunken`, `text-text-secondary`…) קוראים
  `--color-*`, ש-Tailwind מגדיר ב-`:root` כ-`var(--theme-*)` — והערך נפתר פעם אחת ב-`:root`.
  נמדד ב-sort-cards: כפתור ב-header קיבל `rgb(254, 243, 199)` (ה-sunken הבהיר) במקום
  `rgba(255,255,255,0.12)`. התיקון דורס באותו בלוק גם את ה-aliases `--color-*`.
- **`CooldownRing` — ברירות המחדל של הגודל עברו ל-CSS של הקומפוננטה ב-`@layer components`.**
  `SiteBoosterMain` / `SettingsMain` של הקיט מייבאים את `ui/app.css`, שמריץ build שני של
  Tailwind (סורק רק את האפליקציה). ה-chunk הזה נטען אחרי ה-CSS של האפליקציה ומגדיר
  שוב `.text-xl` באותו layer, כך ש-`sm:text-3xl` של הטבעת "נדרס" (נמדד: 20px במקום 30px
  ב-1024px). ‏`ringClass` / `numberClass` / `messageClass` ריקים כברירת מחדל ו-utilities
  של הצרכן עדיין גוברות. (ה-build הכפול עצמו נשאר — ראה בעיות פתוחות בדוח P5.)
- **`tts.ts`** — cast מפורש של `SpeechSynthesisUtterance` ל-`UtteranceLike`; ה-tsconfig
  הקפדני של האפליקציות דחה את ההשמה (`onend` עם פרמטר צר יותר).

---

## 2026-11-19 10:43

### קיט: `StartScreen` — `layout="fill"`, תוכן בין הכותרת לכפתור, ו-tokens תצוגה ל-`slate`

מסך הפתיחה של sort-cards יושב מתחת ל-header ויש בו בורר נושא ברוחב `max-w-lg`
בין הכותרת לכפתור. כדי להעביר אותו ל-`StartScreen` נוספו props תוספתיים:

- **`layout: 'screen' | 'fill'`** (ברירת מחדל `screen` — `min-h-screen` כמו קודם).
  ‏`fill` ממלא את ההורה (`h-full`), גולל בתוכו ומרכז ב-`justify-center-safe`, כך שתוכן
  גבוה מהמסך מתחיל מלמעלה ולא נחתך משני הצדדים.
- **`children`** — snippet בין הכותרת לכפתור, מחוץ לעמודת הכפתור (`max-w-xs`).
- **`class`** — classes נוספים לעטיפה (ריווח, אנימציית כניסה).
- **`slate.css`** — הוגדרו ה-tokens האופציונליים של הכותרת (`--theme-text-heading`
  slate-800, ‏`--theme-font-size-display` ‏`clamp(3rem, 7vmin, 3.75rem)`, משקל 900),
  כמו `text-5xl md:text-6xl font-black` במשחקים. היום רק ה-showcase של
  `kit-test-screen` משתמש ב-`slate`.
- טסטים: 3 טסטים נוספים ב-`test/ui/shell/shell-ssr.spec.ts`.

---

## 2026-11-19 10:40

### קיט: `CooldownRing` ו-`HomeIcon`

- **`CooldownRing`** (`src/ui/primitives/`) — טבעת ספירה לאחור **inline**, בתוך זרימת הדף.
  ב-sort-cards וב-train-addition הטבעת יושבת מתחת לכרטיס / לכפתורי התשובה והתוכן
  נשאר גלוי, כך ש-`CooldownOverlay` (שחוסם את המסך) לא מתאים. ‏props: `untilTs`,
  `durationMs`, `message`, `reserveSpace` (ברירת מחדל `true` — שקופה אבל תופסת מקום,
  כמו במשחקים), `onComplete`, ו-`ringClass` / `numberClass` / `messageClass` עם ברירות
  מחדל שמשחזרות את הגדלים של המשחקים. צבעים מה-theme: `feedback-error` לקשת ולמספר,
  `border-subtle` למסלול.
- **`HomeIcon`** — אייקון בית (Feather), אותו API כמו שאר האייקונים. מחליף את
  `home.svg` המקומי בכפתורי הבית של ה-header.
- טסטים: `test/ui/primitives/cooldown-ring-ssr.spec.ts` (7, node).

---

## 2026-11-19 10:33

### קיט: כלי אודיו משותפים — `sound`, `tts`, הקלטות קוליות, ו-`shuffleArray` ב-index

שלב 5 בתוכנית הפלטפורמה (`docs/platform-plan.md` §9.2) מחלץ את הכפילויות של
`sound.ts` ו-`tts.ts` מהמשחקים לקיט. המודול החדש `src/lib/audio/` מיוצא מ-`index.ts`
בבלוק אחד (יחד עם `shuffleArray`, `CooldownRing`, `HomeIcon`).

#### מה בוצע?

- **`sound.ts`** — `createUiSounds({ success, error, win })` מחזיר `playSuccess` /
  `playError` / `playWin` (no-op כשלא הוגדר). כל צליל הוא `{ src, volume }`; ‏`src`
  יכול להיות פונקציה שנפתרת בזמן ההשמעה (למשל lookup ב-manifest של wordys).
  גם `createSoundPlayer` לשמות חופשיים ו-`playAudio(url)` שמתממש בסוף ההשמעה.
  הנתיבים נשארים אצל כל משחק — הקיט לא קובע איפה הקבצים יושבים.
- **`tts.ts`** — `speakText(text, options)`: ‏Fully Kiosk → Web Speech (`he-IL`, 0.9,
  `cancel()` לפני הקראה) → שקט. ב-Fully ה-Promise מתממש אחרי 800ms (Fully לא מדווח
  סיום). `useFully: false` למשחק שהקריא רק ב-Web Speech (wordys).
- **`voice-assets.ts`** — `createVoiceAssetPlayer({ assets, baseUrl })`: הקלטות MP3
  שנטענות ומפוענחות פעם אחת לזיכרון (Web Audio), עם fallback ל-TTS מהטקסט של הנכס
  כשהקובץ עוד לא נטען. חולץ מ-train-addition.
- **`shuffleArray`** — היה קיים בקיט אבל לא יוצא מ-`index.ts`; עכשיו מיוצא.
- **טסטים** — `test/audio/{sound,tts,voice-assets}.spec.ts` (31 טסטים, node). הסביבה
  (`Audio`, `speechSynthesis`, `fully`, `fetch`, `AudioContext`) מוזרקת דרך options.

#### החלטות

- **סוג `FullyTts` מינימלי** — העותקים המקומיים הצהירו `declare global { Window.fully }`
  עם interface חלקי, וזה התנגש בהצהרה של הקיט (6 שגיאות `svelte-check` ב-sort-cards,
  train-addition ו-passcode). המודול של הקיט לא מצהיר על `Window` — הוא קורא את
  `window.fully` דרך cast מקומי.
- **התנהגות זהה לעותקים** — `Audio` חדש בכל השמעה, כשלים ב-`console.warn` בלבד,
  Promise שתמיד מתממש.

---

## 2026-11-19 10:45

### שלב 2 בתכנית הפלטפורמה — ContentProvider רב-צירי בקיט, הלוטו עבר אליו

חוזה ה-ContentProvider יצא מהלוטו ל-`learn-booster-kit` והורחב לצירי בחירה (`docs/platform-plan.md` §5), כהכנה ל-find-letter עם אותיות × ניקוד (שלב 3).

#### מה בוצע?

**1. הקיט — `packages/learn-booster-kit/src/content/`**

- `SelectionAxis`, `ProviderSelection`, `ContentProvider<TSettings, TItem>` (`selectionAxes`, `generateDeck`, `isValidCombination`, `getDefaultSelection`...).
- פונקציות טהורות לבחירה ול-deck, כולל מכפלה קרטזית עם סינון; `validateSelection` / `parseSelection` מחזירים `Result`.
- `createContentRegistry` + `resolveGameContent` (הצהרת משחק), `legacyToMultiAxis` (§5.5), `AxisSelector` (§5.6).
- 94 בדיקות חדשות (303 בקיט). מדריך: `packages/learn-booster-kit/docs/content-provider.md`.

**2. הלוטו — `apps/lotto-game`**

- שלושת ה-Providers הומרו ל-Providers טבעיים עם ציר יחיד; מסך הבחירה הוא `AxisSelector` של הקיט.
- הגדרות שמורות v2 → v3 (`contentSelections` / `contentSettings` לכל provider) דרך `registerGameSchema` + `runGameSettingsMigrations` של הקיט.
- 125 בדיקות server עוברות; build עובר.

**3. תיעוד**

- `docs/platform-plan.md` — §4 שלב 3 סעיף 1 סומן כבוצע; §6.4 — החלטת ה-registry.

#### החלטות ארכיטקטורה

- **Registry ב-kit כ-factory + הצהרת משחק** (פירוט ב-platform-plan §6.4).
- **הבחירה מחוץ ל-settings של ה-Provider** — `ProviderSelection` אחיד לכל המשחקים.
- find-letter ו-sort-cards לא נגעו (שלב 3 בהמשך).

## 2026-11-19 10:25

### קיט: `PlayIcon`

אייקון ▶ מלא (`fill="currentColor"`) נוסף ל-`src/ui/primitives/icons/` ומיוצא מ-`index.ts`,
באותו API כמו שאר האייקונים (`size`, `class`). ‏"איפה האות?" משתמש בו בכפתור
ההתחלה של מסך הפתיחה. טסט: `test/ui/primitives/play-icon-ssr.spec.ts`.

---

## 2026-11-19 10:20

### קיט: הרחבות תוספתיות ל-shell ול-CooldownOverlay לקראת מיגרציית find-letter

שלב 1 בתוכנית הפלטפורמה (`docs/platform-plan.md`) מעביר את "איפה האות?"
לקומפוננטות של הקיט. כדי לשמור על המראה של המשחק, נוספו לקומפוננטות props
עם ברירות מחדל שלא משנות את ההתנהגות הקיימת.

#### מה בוצע?

- **`GameShell`** — `background: 'none'` (שקוף, כשהאפליקציה מציירת gradient משלה)
  ו-`layout: 'page' | 'fill'`. ‏`fill` ממלא את ההורה (`h-full`) ונותן ל-`<main>`
  גובה מוגדר, כך שלוח שמחשב את גודלו מ-`height: 100%` לא חורג מהמסך.
- **`HeaderBar`** — `balanced` (ברירת מחדל `false`). כש-`true` לשני הצדדים יש
  רוחב שווה והמרכז ממורכז ביחס ל-header כולו.
- **`StartScreen`** — `background: 'none'`; ל-`primaryAction` נוספו `color`,
  `icon` (snippet מוביל, לפני ה-label) ו-`class`. הכותרת קוראת tokens אופציונליים.
- **`CooldownOverlay`** — `position: 'fixed' | 'absolute'` (ברירת מחדל `fixed`)
  ו-`ariaLabel` ל-alertdialog.
- **Theme** — tokens אופציונליים חדשים: `--theme-text-heading`,
  `--theme-font-size-display` ו-`--theme-font-weight-display`. רק `find-letter.css`
  מגדיר אותם; בשאר ה-themes הקומפוננטה נופלת לברירות המחדל הקודמות. הרשימה
  מתועדת בראש `tokens.css`.
- **טסטים** — `test/ui/shell/shell-ssr.spec.ts` ו-`test/ui/primitives/cooldown-overlay-ssr.spec.ts`
  (14 טסטים, `svelte/server` ב-node; לא דורשים דפדפן).

#### החלטות

- **SSR tests בקיט** — טסטי ה-browser של הקומפוננטות ב-`apps/kit-test-screen` דורשים
  Playwright browser. בדיקות ה-props החדשים רצות ב-node דרך `render` של `svelte/server`
  על ה-HTML שנוצר.
- **tokens אופציונליים עם fallback** — במקום להוסיף token חובה לכל 8 ה-themes.


---

## 2026-05-28 00:00

### סדר בתיעוד — ארכיון, AGENTS.md לכל apps, תוכנית עבודה

סקירת כוללת של כל מסמכי הפרויקט. חמישה מסמכי spec שהסתיימו הועברו לארכיון,
פקודת יצירת app נשמרה, AGENTS.md נוצרו לכל 9 האפליקציות שחסרו,
ותוכנית עבודה כוללת נכתבה לכל הפתוחים.

#### מה בוצע?

**1. ארכיון — `docs/archive/` (5 קבצים)**

- `component-system-spec.md` — spec לבניית component system, בוצע (30 קומיטים)
- `find-letter-config-migration.md` — POC spec, מוזג ולא פעיל
- `migration-system-spec.md` — spec מיגרציות, הושלם (19/19 DoD items)
- `migration-system-verification-report.md` — דוח verification ללא פריטים פתוחים
- `sv-create.md` — פקודה קצרה, לא מסמך

**2. `docs/coding-conventions.md` — הוספת §12**

- פקודת `sv create` המלאה (מ-sv-create.md) נשמרה תחת "יצירת App חדש"

**3. `AGENTS.md` לכל 9 האפליקציות שחסרו**

- נוצרו עם Svelte MCP instructions + הערת סטטוס ייחודית לכל app:
  `find-letter-game`, `jigsaw-puzzle-game`, `kit-test-screen`, `learn-booster`,
  `main`, `passcode-practice`, `read-faster`, `sort-cards-game`, `train-addition-game`
- `wordys-game/AGENTS.md` עודכן — הוסרו כללים ישנים שסתרו את root
  (בעיקר: `&&` מותר vs. האיסור שב-root)

**4. `docs/platform-plan.md` — הוספת §9: משימות פתוחות**

- קריטי/חוב-טכני: `registerGameSchema` ל-find-letter, בדיקת `updateGameSettings` → Result, Svelte warnings
- DRY לא טופל: `sound.ts` ×6, `tts.ts` ×3, `shuffle` שכבר בkit אבל לא בשימוש
- עמידה בכללים: hardcoded Hebrew ב-~8 אפליקציות
- רספונסיביות: טבלת 6 viewports מ-`design-specs.md` + רשימת משחקים לבדיקה
- החלטות ממתינות: `read-faster`, `jigsaw-v1`, `learn-booster`

#### החלטות ארכיטקטורה

- **`design-specs.md` נשאר פעיל** — נמצא שהוא מכיל דרישות viewport שלא הושלמו לכל המשחקים. לא הועבר לארכיון.
- **AGENTS.md של app = דק** — רק Svelte MCP + הפניה ל-root + סטטוס. הכללים המלאים ב-root AGENTS.md.

---

## 2026-05-17 12:30

### Pilot מיגרציה ראשון: find-letter-game משתמש ב-configManager של הקיט

POC להוכחה שהמכניזם של `gameSettings` בפרופיל (שבנה הסוכן המקביל
בקיט) עובד בפועל על משחק חי. הניסוי בוצע על branch ניסיוני
(`experiment/find-letter-config-manager`) ומוזג ל-dev אחרי בדיקה
ידנית מקיפה בדפדפן.

#### מה בוצע?

**1. הרחבת ה-API של הקיט — namespace `configManager`** (1 שורה, additive)

ב-`packages/learn-booster-kit/src/index.ts` נוסף:
```ts
export * as configManager from './lib/config/config-manager';
```

מאפשר ל-consumers לייבא `configManager.X()` במקום named imports
בודדים. ה-flat exports הקיימים נשמרו ל-tree-shaking.

**2. מיגרציית `SettingsStore` של find-letter ל-configManager**

הקובץ `apps/find-letter-game/src/lib/stores/settings.svelte.ts` עבר
שכתוב משמעותי:

- `class SettingsStore` הוסר → `export const settings = $state({...})`
- מקור-אמת יחיד: `makeDefaults()` + `type = ReturnType<typeof makeDefaults>`
- Derivations (`totalCellsInGrid` וכו') נשארות כ-reactive getters
- Echo cancellation דרך `JSON.stringify` compare (אין flag stateful)
- Fast-path: קריאה ישירה מ-`learn-booster-profiles:v1` ב-localStorage,
  כדי שה-settings יופיעו מיד בלי להמתין ל-`boosterService.init` (שטוען
  Google Drive — איטי)
- מיגרציה חד-פעמית מהמפתח legacy `find-letter-game-settings`
- Filter ל-intermediate notifications מהקיט (cache stale)
- **אפס שינוי בקומפוננטות צרכניות** — אותו API ל-`settings.gridSize` וכו'

**3. 6 regression tests חדשים**

`settings.regression.test.ts` מגן מ-3 הבאגים שזוהו בבדיקה:
- toJSON בתוך $state יוצר state_snapshot_uncloneable
- DataCloneError ב-cloneConfig של הקיט מונע sync לפרופיל
- selectedLetterIds כ-proxy שובר structuredClone

**4. מסמכים תכנוניים**

- `docs/find-letter-config-migration.md` — ה-spec ההיסטורי של הניסוי
- `docs/component-system-spec.md` — spec של מערכת הקומפוננטות
  המשותפת (4 חלקים, 30 קומיטים, נכתב ע"י Opus ובוצע ע"י Sonnet
  במהלך אותו סשן)

#### החלטות ארכיטקטורה

- **Adapter pattern, לא Reactive Wrapper בקיט** (אופציה A מתוך 2-3
  שנשקלו): נשאר ה-SettingsStore כ-reactive layer ב-find-letter,
  רק ה-storage backend עבר ל-configManager. הקיט לא ידע על Svelte
  reactivity, וכל משחק עתידי שירצה adapter יעתיק את הקובץ הזה
  ויתאים. אם נמיגר 3+ משחקים — אז שווה להוציא ל-factory בקיט.

- **`learn-booster-profiles:v1` הוא ה-source of truth, לא
  `learn-booster-config`**: ה-cache של הקיט עלול להיות stale
  (מ-buggy $effect שרץ לפני init). הfilter בקובץ שלנו מסתמך על
  הפרופיל הישיר.

- **$state אובייקט יחיד עם getters, לא class עם 9 שדות**: דרישה
  של המשתמש לאיחוד ה-DRY (9 שדות פעם אחת ב-`makeDefaults()`,
  לא 5×9=45). ה-API לצרכן זהה לחלוטין ל-class הישן.

#### מעקפים ופתרונות

- **`$state.snapshot()` לא מכבד `toJSON` ב-object literal**: נכתב
  ב-learnings.md הגלובלי. הפתרון: helper `dataSnapshot()` עצמאי
  שבונה plain object מ-DATA_KEYS.

- **`subscribeGameSettings` יורה סינכרונית מיד עם הרישום**: יוצר
  אתגר ל-init order. הפתרון: ב-callback עם `s === undefined`,
  לאתחל את `lastSyncedJson` ל-snapshot של ה-state הנוכחי, כך
  שה-$effect הראשון יראה "אותו דבר" וידלג.

#### מצב אחרי merge ל-dev

- 3 קומיטים נוספו לdev (`d192770`, `1ebc02f`, `8d6cce4`)
- branch ניסיוני נמחק לאחר merge מוצלח
- production build נבדק בדפדפן (`musicode-find-letter-exp.nue.tuns.sh`)
- אם יש להגר משחקים נוספים — הקובץ של find-letter הוא ה-template

---

## 2026-05-16 16:30

### כללי קוד מאוחדים — `AGENTS.md` + `coding-conventions.md` + `functional-programming.md`

איחוד כללי הקוד למסמכים מרכזיים בעקבות זיהוי פיזור: היו כללים ב-`GEMINI.md` של ה-root, ב-`AGENTS.md` של חלק מה-apps (wordys-game היחיד מפורט, השאר רק Svelte MCP), וב-`apps/read-faster/ללא כותרת.md` (שכלל את החלק המפורט ביותר על FP ו-Result type).

#### מה בוצע?

**1. `AGENTS.md` בשורש (חדש)** — entry point רזה

- תקציר של הכללים הקריטיים (שפה, stack, FP, תהליך עבודה, files)
- 7 "חוקי זהב" חיוביים (החזר Result, השתמש ב-language.ts, וכו')
- הפניות ל-5 מסמכי תיעוד עיקריים
- מבנה הפרויקט בקיצור

**2. `docs/coding-conventions.md` (חדש)** — 11 פרקים על קוד

- שפה ותקשורת (עברית למשתמש, אנגלית לשמות)
- Stack (SvelteKit 5, Tailwind 4, Bun, ArkType)
- TypeScript + Svelte 5 (runes, snippets, onclick, $bindable)
- שמות קבצים (PascalCase / kebab-case / `.svelte.ts`)
- מבנה תיקיות עם co-location
- **תיעוד פר-app** — מסומן כ"בתהליך" (~5/12 apps מכילים `AGENTS.md` עדיין)
- תהליך עבודה עם **3 מודלי אישור לקומיטים**:
  - מודל א — Per-commit (ברירת מחדל)
  - מודל ב — Batch approval (כמה קומיטים יחד עם אישור גלובלי)
  - מודל ג — Session-level autonomous (לסשנים ללא השגחה, ברשות מפורשת)
- בדיקות (עברית מומלץ, אנגלית מקובל, עקביות בקובץ)

**3. `docs/functional-programming.md` (חדש)** — כללי FP

- "Functional Core, Imperative Shell" כעיקרון מנחה
- מה כן: pure functions בלוגיקה (migrate, validate, shuffle, score)
- מה לא: FP אגרסיבי ב-UI / על Svelte runes
- `Result<T, E>` במקום `throw` ב-public API
- ❌ לא Effect.ts / fp-ts / monads
- Composition over inheritance
- Checklist לפני כל פונקציה חדשה
- מצב הפרויקט נכון לעכשיו + יעדי המרה

**4. מחיקת `GEMINI.md` בשורש**

- הוסר. הוא הכיל "Project Rules for Wordy's Game" שעלו עכשיו כפילות עם `AGENTS.md` החדש.
- Gemini CLI יקרא `AGENTS.md` אם `GEMINI.md` לא קיים.

#### החלטות ארכיטקטורה

- **מבנה היברידי: AGENTS.md רזה + מסמכים מפורטים**: בחירה בין מסמך-יחיד גדול לבין AGENTS.md + מסמכים מודולריים. בחרנו במודולרי כי כל מסמך מתחזק את עצמו בקצב משלו (game-design-rules ו-functional-programming השונים בעולמם), וה-AGENTS.md משמש כ-index.

- **FP חכם ולא קנאי**: לא Effect.ts/fp-ts. בעיקר Result type ו-pure helpers. Svelte 5 runes נשארים native (mutable). ה-tradeoff: לא port-able ל-Go (לא יעד פה), אבל גם לא נלחמים ב-framework.

- **ArkType ולא Zod**: הקיט כבר משתמש ב-ArkType. read-faster המליץ Zod, אבל הוא חריג. במונוריפו — ArkType סטנדרט.

- **אסור `&&` באופן מלא**: סתירה בין `GEMINI.md` הישן (התיר `&&`) לבין סקיל `commit` (אסר). הכרענו ל"אסור" כי הוא מאפשר בדיקת פלט בין פקודות.

- **3 מודלי אישור**: per-commit לעבודה בליווי, batch לעבודה רציפה, autonomous לריצות לילה. המודלים נבחרים לפי הסכמה גלובלית בתחילת הסשן, לא פר-קומיט.

#### מעקפים ופתרונות

- **שמות טסטים מעורבים**: סקרנו את כל קבצי הטסט וגילינו שלא כל הטסטים בעברית. במקום לכפות אחידות מלאה, הכלל הוא "עברית מומלצת + עקביות בתוך הקובץ".

---

## 2026-05-16 01:22

### תיעוד פלטפורמיזציה — קביעת תוכנית ארוכת-טווח לאיחוד 12 המשחקים

נקבעו מסמכי ההפניה לתהליך איחוד פלטפורמת המשחקים: כללי עיצוב משותפים, ותוכנית רב-שלבית לפלטפורמיזציה הדרגתית בהשראת Bitsboard.

#### מה בוצע?

**1. `docs/game-design-rules.md` (חדש, 362 שורות)**

- מסמך כללי-עיצוב לכל המשחקים הלימודיים
- 10 סעיפים: booster, AdminGate, sounds, cooldown, TTS, settings, persistence, accessibility, language, debugging
- מקור-אמת לכל משחק חדש או רפקטור משחק קיים

**2. `docs/platform-plan.md` (חדש, 418 שורות)**

- תוכנית 6 שלבים לאיחוד הפלטפורמה: חילוץ קוד משותף → Themes → הפרדת תוכן → Providers → Backend → איחוד דומיין
- ארבע החלטות אסטרטגיות: Composition (Shell משותף → איחוד עתידי), Content (היברידי בסגנון Bitsboard), הגירה (Strangler לפי שכבה), היקף (טכני עכשיו)
- מפת 12 ה-apps עם קטגוריזציה (חלוצים / מועמדים / מקובעים בריאים / חריגים / תשתית)
- סקירת פטרני ContentProvider (Provider של lotto + Data Pack של sort-cards)
- הצעת הרחבה ל-`SelectionAxis` לתמיכה במכפלה קרטזית (עיצור × ניקוד) — מבחן הקצה שיוודא שהמנגנון מספיק לכל משחק עתידי

#### החלטות ארכיטקטורה

- **שני מסמכים נפרדים**: `game-design-rules` הוא ספסיפיקציה ("איך משחק *צריך* להיראות"), `platform-plan` הוא ROADMAP ("איך מגיעים לשם"). הפרדה מאפשרת לעדכן כל אחד בקצב משלו.
- **תיעוד פלטפורמה במונוריפו ולא בקיט**: התוכנית רוחבית ל-12 ה-apps + 2 ה-packages, לא ספציפית ל-`learn-booster-kit`. מקומה הטבעי ב-`docs/` של השורש.

---

## 2026-04-03 22:00

### סקריפט יצירת אודיו עם ElevenLabs V3

סקריפט כללי חדש (shared) ליצירת קבצי אודיו בעברית באמצעות ElevenLabs V3 API — חלופה ל-Gemini TTS הקיים.

#### מה בוצע?

**1. סקריפט ראשי — `scripts/generate-audio-elevenlabs.ts`**

- שימוש במודל `eleven_v3` בלבד — הדור האחרון של ElevenLabs, תומך 70+ שפות כולל עברית
- פלט MP3 באיכות `mp3_44100_128`
- קלט מקובץ JSON חיצוני (פורמט: `[{ filename, text }]`)
- CLI args: `--input`, `--output`, `--voice-id`, `--stability`, `--similarity`
- retry logic על שגיאות 429 (rate limit) ו-500 (שרת)
- דילוג אוטומטי על קבצים קיימים
- תיעוד מלא בעברית בגוף הסקריפט (JSDoc + inline)

**2. קובץ דוגמה — `scripts/example-phrases.json`**

- 5 משפטים לדוגמה בעברית מנוקדת

**3. משתנה סביבה**

- `ELEVENLABS_API_KEY` נוסף ל-`.env`

#### החלטות ארכיטקטורה

- **סקריפט כללי בשורש במקום בתוך אפליקציה**: הסקריפט ב-`scripts/` ברמת המונוריפו כי הוא לא שייך לאפליקציה ספציפית — כל אפליקציה יכולה להכין קובץ JSON משלה ולהשתמש בו
- **קובץ JSON חיצוני במקום מערך בתוך הקוד**: מאפשר שימוש חוזר ללא שינוי הסקריפט
- **ElevenLabs V3 במקום Gemini TTS**: איכות דיבור גבוהה יותר עם טווח רגשי רחב והבנה הקשרית

---

## 2026-03-04 19:00

### learn-booster-kit — תיקון pointer-events במודל ובקונטיינר

תיקון שני באגים ב-CSS של learn-booster-kit שגרמו לקליקים לא מכוונים על אלמנטים מאחורי מודל שקוף.

#### מה בוצע?

**1. תיקון selector ב-BoosterContainer.svelte**

- בעיה: `:global(#learn-booster-root > .fixed)` לא תפס אלמנטים nested, רק ילדים ישירים
- תיקון: הסרת `>` — `:global(#learn-booster-root .fixed)` כדי לתפוס כל צאצא עם `.fixed`

**2. תיקון pointer-events ב-Modal.svelte**

- בעיה: מודל שקוף (`opacity: 0`) עדיין תפס קליקים, חסם אינטראקציה עם רכיבים מאחוריו
- תיקון: `pointer-events: none` במצב נסתר, `pointer-events: auto` במצב `.visible`

---

## 2026-02-26 12:00

### הגדרות טיימר אוברליי — הפעלה/כיבוי + מיקום וגודל בגרירה

הוספת ממשק הגדרות לטיימר ה-Web Overlay, המאפשר למורה להפעיל/לכבות את הטיימר, לבחור את מיקומו על המסך בגרירה, ולשנות את גודלו.

#### מה בוצע?

**1. אחסון הגדרות אוברליי (חדש)**

- מודול `overlay-settings.ts` — אחסון `enabled`, `xPercent`, `yPercent`, `sizePx` ב-localStorage
- סנכרון אוטומטי לאוברליי דרך אירוע `StorageEvent` (same origin, different browsing context)
- ברירות מחדל: מופעל, שמאל-אמצע (6%, 50%), גודל 140px

**2. קומפוננטת הגדרות `OverlayTimerSettings.svelte` (חדשה)**

- Toggle הפעלה/כיבוי הצגת הטיימר
- כפתור "מיקום וגודל הטיימר" — פותח מסך גרירה full-screen עם רפליקת טיימר
- בלון צף קומפקטי בשליש התחתון עם כפתורי +/- לגודל (80-220px) וכפתורי שמור/ביטול
- גרירה באמצעות Pointer Events API (תומך טאצ' ומאוס)

**3. עדכון OverlayTimerPage.svelte**

- מיקום מוחלט מבוסס אחוזים (`position: absolute` + `transform: translate(-50%, -50%)`) במקום flex
- גודל דינמי — SVG ופונט מותאמים ל-`sizePx`
- בדיקת `enabled` — הטיימר מוצג רק כש-`timer.isActive && overlaySettings.enabled`
- האזנה ל-`storage` event לעדכון בזמן אמת מדף ההגדרות

**4. עדכון booster-service.ts**

- בדיקת `loadOverlaySettings().enabled` לפני הגדרת Web Overlay ב-Fully ולפני שליחת פקודות start/stop

**5. שילוב בהגדרות**

- הוספת `<OverlayTimerSettings />` ב-`SettingsForm.svelte` (learn-booster-kit) — כל אפליקציה שמשתמשת בטופס מקבלת אוטומטית
- הוספת `<OverlayTimerSettings />` בהגדרות sort-cards-game

#### החלטות ארכיטקטורה

- **localStorage ולא Config**: הגדרות תצוגה ספציפיות למכשיר, לא הגדרות פדגוגיות. החלפת פרופיל לא צריכה להשפיע.
- **StorageEvent ולא BroadcastChannel**: אין צורך להרחיב את הפרוטוקול הקיים — `StorageEvent` מספיק לסנכרון חד-כיווני של הגדרות.
- **Pointer Events API**: עובד בטאצ' ומאוס, כולל `setPointerCapture` לגרירה חלקה.

#### מעקפים ופתרונות

- **לחיצה על כפתורים מזיזה טיימר**: הוספת `stopPropagation()` על כל pointer events בפאנל הצף, כדי שלחיצה על כפתורי +/- או "שמור" לא תזיז את הטיימר.
- **בלון צף קומפקטי**: עיצוב הפאנל כבלון קטן ב-`bottom: 15%` עם כפתורי +/- במקום slider, כדי לא לחסום את אזור הגרירה.

---

## 2026-02-22 02:45

### עדכון קבצי בדיקות learn-booster-kit לאחר רפקטורינג מבנה src

עדכון `test/src.ts` וכל קבצי ה-spec כדי שיתאימו למבנה הקבצים החדש שנוצר ברפקטורינג קודם (ארגון מחדש לתת-תיקיות `config/`, `video/`, `fully-kiosk/`), ועדכון מפתחות localStorage שהשתנו מ-`gingim-booster-*` ל-`learn-booster-*`.

#### מה בוצע?

**1. test/src.ts — מקור אמת יחיד לנתיבי ייבוא בבדיקות**

- עודכנו כל הנתיבים לאחר הרפקטורינג:
  - `../src/lib/sleep` ← `../src/lib/utils/sleep`
  - `../src/lib/config-manager` ← `../src/lib/config/config-manager`
  - `../src/lib/default-config` ← `../src/lib/config/default-config`
  - `../src/lib/profile-manager` ← `../src/lib/config/profile-manager`
  - `../src/lib/video-loader` ← `../src/lib/video/video-loader`
  - `../src/lib/get-app-list` ← `../src/lib/fully-kiosk/get-app-list`

**2. קבצי spec — תיקון נתיבי vi.doMock ו-dynamic imports**

- `test/get-app-list.spec.ts`: עודכנו מסכות ל-`fully-kiosk/fully-kiosk`, `config/config-manager`, ויבוא דינמי ל-`fully-kiosk/get-app-list`.
- `test/video-loader.spec.ts`: עודכנו מסכות ל-`video/google-drive-video`, `fully-kiosk/fully-kiosk`, ויבוא דינמי ל-`video/video-loader`.
- `test/profile-manager.spec.ts` + `test/profile-manager.migration.spec.ts`: תוקנו ייבואים ל-`config/default-config` ו-`config/profile-manager`.

**3. עדכון מפתחות localStorage בבדיקות**

- `config-manager.spec.ts`: המפתח `gingim-booster-config` ← `learn-booster-config`.
- `config-manager.migration.spec.ts`: עודכנו הבדיקות מ"לפני רפקטורינג" ל"אחרי רפקטורינג" — הבדיקות כעת מוודאות שמירה תחת המפתח החדש ו-null תחת הישן.
- `profile-manager.spec.ts` + `profile-manager.migration.spec.ts`: המפתח `gingim-booster-profiles:v1` ← `learn-booster-profiles:v1`.

#### תוצאה

14/14 קבצי בדיקות עוברים, 106 בדיקות עוברות, 9 todo.

---

## 2026-02-21 00:00

### ייצוא CSS מ-learn-booster-kit — הסרת @source עם path יחסי

הפיכת `learn-booster-kit` לpackage שמייצא את ה-CSS שלו עצמו, כך שאפליקציות צורכות לא צריכות לדעת על מבנה הקבצים הפנימי.

#### מה בוצע?

**1. learn-booster-kit — הוספת CSS export**

- נוצר `src/styles.css` עם `@source '.'` — מורה ל-Tailwind לסרוק את כל `src/`.
- נוסף export רשמי בpackage.json: `"./styles": "./src/styles.css"`.

**2. כל האפליקציות הצורכות**

- הוחלף `@source '../../../../packages/learn-booster-kit'` ב-`@import 'learn-booster-kit/styles'` בכל `layout.css`.
- `kit-test-screen`: עודכן גם ה-alias ב-`vite.config.ts` מ-`src/index.ts` ל-`src/` (ספרייה), כדי ש-`learn-booster-kit/styles` יפנה ל-`src/styles.css` דרך ה-alias.

#### החלטות ארכיטקטורה

- `**@import 'package/styles'` במקום `@source '../node_modules/package'`\*\*: זהו הפטרן המוצהר של Tailwind CSS 4 לספריות — הספרייה מייצאת קובץ CSS עם `@source`, הצרכן עושה `@import`. הفائدה: הצרכן לא צריך לדעת מה מבנה הקבצים הפנימי של הpackage.
- `**@source '.'` ולא נתיב ספציפי\*\*: סורק את כל `src/`, כולל קבצים עתידיים, ללא צורך לעדכן את הconfigs.

---

## 2026-02-19 18:26

### הקשחת lifecycle ב-learn-booster-kit ושיפור ברירת מחדל לווידאו

בוצעו שינויים בספרייה המשותפת `learn-booster-kit` כדי למנוע שימוש בשירות לפני אתחול, לשפר אבחון תקלות בזרימות תגמול, ולעדכן ברירת מחדל למקור וידאו מבוסס Google Drive.

#### מה בוצע?

**1. BoosterService - הקשחת אתחול וניהול מצב**

- נוספה אכיפת אתחול (`ensureInitialized`) לפני גישה ל-`config`, `timer`, `isRewardActive` ולפני רישום controls.
- `init()` מחזיר מופע מאותחל מסוג `BoosterServiceInitialized`.
- התווסף ייצוא type ציבורי `BoosterServiceInitialized` דרך `src/index.ts`.
- נוסף `activeRewardSessionId` כדי לשייך פעולות async לסשן reward ספציפי ולהקטין זליגת מצב בין סשנים.

**2. אבחון Timeout בזרימות Reward**

- נוספה תשתית `startRewardWatchdog` עם payload אבחוני (טיימר, סטטוס מודאל, סימני stall וסיבת חשד).
- חיבור watchdog לזרימות `video`, `site`, `app` עם ניקוי subscriptions/timeout בסיום.
- הורחב watcher של Fully עם `getStatus()` לטובת דיווח מדויק יותר ב-timeout.

**3. ברירות מחדל קונפיגורציה**

- עודכנה ברירת המחדל `video.source` מ-`local` ל-`google-drive` בקובץ `default-config`.

#### החלטות ארכיטקטורה

- **Guard ברמת Service במקום להסתמך על סדר קריאות חיצוני**: נבחרה אכיפה פנימית בשירות כדי למנוע שימוש שגוי גם אם צרכן ספרייה לא ממתין נכון ל-`init`.
- **Watchdog תצפיתי ולא מנגנון ביטול כפוי**: נבחר logging אבחוני במקום force-close, כדי להימנע מהחמרת תקלות UX ולתת שקיפות לצווארי בקבוק אמיתיים בזמן ריצה.

## 2026-02-11 13:00 - עדכוני TTS ו-Kiosk (Train Game)

נוספה תמיכה ב-Fully Kiosk Browser עבור Text-to-Speech ואפשרות לשינוי נוסח השאלה.

### 🚀 מה בוצע

1. **Fully Kiosk Polyfill**:

- נוסף ממשק `FullyKiosk` ומימוש ב-`tts.ts`.
  - המערכת מזהה אוטומטית אם היא רצה ב-Fully Kiosk ומשתמשת במנוע ה-TTS המובנה שלו (אמין יותר בקיוסק).

2. **שאלה ומשוב מפורטים**:

- נוספה הגדרה חדשה: `detailedQuestion`.
  - **משוב הצלחה מפורט**: "נכון! 3 ועוד 3 שווה 6! כל הכבוד!".
  - **חזרה על השאלה בעת טעות**: אם "שאלה מפורטת" פעילה, לאחר טעות המערכת תשאל שוב "כמה זה X ועוד Y?" כדי לחזק את הלמידה.
  - **מקור אמת יחיד (`VOICE_ASSETS`)**: כל קבצי הקול והטקסטים אוחדו לאובייקט אחד ב-`tts.ts`, המאפשר ניהול קל ושימוש ב-TTS כגיבוי לכל חלק חסר.

3. **ממשק משתמש**:

- נוסף מתג (Toggle) בהגדרות לשליטה על "שאלה מפורטת".

---

## 2025-12-24 19:33 - עדכון Workflow לתיעוד פיתוח

עודכנו קבצי ה-workflows של תהליך התיעוד עם הנחיות מפורטות יותר.

### 🛠️ מה בוצע

**1. עדכון `update_walkthrough.md`:**

- **מיקום תיעוד**: הוספת הבהרה - שינויים ספציפיים לפרויקט יתועדו בתוך תיקיית הפרויקט, שינויים חוצי-פרויקטים יתועדו בתיקייה הראשית.
- **הדגשת שעה**: הוספת הערה שחובה לציין תאריך **ושעה** מלאים.
- **קטגוריות חדשות**:
  - **החלטות ארכיטקטורה** - תיעוד למה נבחרה גישה מסוימת על פני אחרות.
  - **מעקפים (Workarounds)** - תיעוד פתרונות לבעיות ספציפיות עם הסבר.

**2. עדכון `commit.md`:**

- הוסרה כפילות תיעוד ה-walkthrough והוחלפה בהפניה ל-workflow הייעודי.

#### החלטות ארכיטקטורה

- **הפרדת תיעוד לפי פרויקט**: החלטה לכתוב תיעוד ספציפי בתוך כל פרויקט (ולא בתיקייה מרכזית) כדי לשמור על קשר הדוק בין הקוד לתיעוד שלו.

---

## 24/12/2025 18:50 - סידור מבנה קומפוננטות (Co-location)

בוצע ארגון מחדש של מבנה הקומפוננטות בכל הפרויקטים בהתאם לעיקרון **Co-location** - מיקום קומפוננטות ייחודיות לדף בתוך תיקיית `_components` ליד ה-Route שלהן.

### 🚀 מה בוצע

1. **הגדרת סטנדרט**:

- נוצר מסמך [docs/component_structure.md](file:///d:/UserProjects/ThzoharHalev/learn-games-project/docs/component_structure.md) המתעד את האפשרויות והסטנדרט שנבחר.

2. **train-addition-game**:

- 8 קומפוננטות הועברו ל-`src/routes/game/_components`
  - `SettingsControls` הועבר ל-`src/routes/settings/_components`
  - נשאר רק `HeaderBar` ב-`src/lib/components` (משותף)

3. **wordys-game**:

- 8 קומפוננטות הועברו ל-`src/routes/(no-settings)/game/[shelfId]/[boxId]/_components`
  - `SettingsControls` הועבר ל-`src/routes/admin/settings/_components`
  - `src/lib/components` נמחק (ריק)

### 📚 הנחיות להמשך

- קומפוננטות בשימוש יחיד: למקם בתיקיית `_components` של ה-Route.
- קומפוננטות משותפות: למקם ב-`src/lib/components`.

---

## 18/12/2025 - העברת רכיבים משותפים לספרייה (Refactor)

### 📦 העברת רכיבים ל-Share Library

הועברו הרכיבים `ProgressWidget` ו-`AdminGate` מתוך `apps/wordys-game` לספרייה המשותפת `packages/learn-booster-kit`.
המטרה היא לאפשר שימוש חוזר ברכיבים אלו בכל אפליקציות הפרויקט.

### 🛠️ שינויים שבוצעו

1. **learn-booster-kit**:

- הוספו הרכיבים `src/ui/ProgressWidget.svelte` ו-`src/ui/AdminGate.svelte`.
- עודכן `src/index.ts` לייצוא הרכיבים החדשים.

2. **wordys-game**:

- הוחלפו הייבואים המקומיים בייבוא מהספרייה המשותפת.

3. **train-addition-game**:

- עודכנו הרכיבים לשימוש ברכיבים המשותפים.

---

## 13/12/2025 - תיקון לולאת בנייה (Build Loop Fix)

תוקנה בעיה שגרמה ללולאה אינסופית בעת הרצת `bun run build`.

### 🐛 הבעיה

שימוש בפקודות `npm run ... --workspaces` בתוך סביבת Bun גרם לרקורסיה אינסופית.

### 🛠️ התיקון

- עודכנו סקריפטים ב-`package.json` הראשי לשימוש בפקודה `bun run --filter '*' ...`.

---

## 13/12/2025 - עדכון נהלי פרויקט ותצורה

עודכנו חוקי הפרויקט (`GEMINI.md`) והגדרות התצורה כדי ליישר קו עם סטנדרטים חדשים של עבודה ושפה.

### 📜 מה בוצע

1. **עדכון נהלי פרויקט (`GEMINI.md`)**:

- **שפה**: הוגדר כי שדות ממשק המשימה יהיו בעברית בלבד.
  - **קוד**: הוסף סעיף המגדיר כי הערות ייכתבו בעברית, שמות באנגלית.

2. **תצורה**:

- עודכן `.gitignore` כך שיתעלם מקבצי לוג.

---

## 13/12/2025 - הגירה למונוריפו (Monorepo)

הושלם בהצלחה תהליך איחוד הפרויקטים למבנה מונו-ריפו (Monorepo).

### 🚀 מה בוצע

1. **יצירת מבנה**: הפרויקט אורגן מחדש עם תיקיות `apps/` ו-`packages/`.
2. **מיזוג היסטוריה**: השתמשנו ב-`git-filter-repo` לשכתוב ההיסטוריה.
3. **גיבוי**: נוצר ענף `original-state-backup`.

### 📂 סטטוס נוכחי

- **ענף ראשי**: `main` (מכיל את המונוריפו המאוחד).
- **גיבוי**: `original-state-backup`.



## 2026-12-02 20:37 +0200 — חזרה לעמוד המשחקים מתוך הגדרות המורה

### מה בוצע?

ב־`GameSettingsPage` נוספה פעולת מורה משנית "חזרה לעמוד המשחקים", עם `HomeIcon` מסוג SVG ומלל מ־`src/ui/language.ts`. שש אפליקציות המשחק מעבירות את `$app/paths.base` דרך `basePath`; הכפתור מוצג רק כשהערך מתחיל ב־`/games/`. ברירת המחדל ריקה, כך שבנייה עצמאית וצרכנים אחרים אינם מציגים אותו. אין בדיקת referrer ואין תלות של הקיט במודולי SvelteKit. כפתורי הבית, מסכי התלמיד, יעדי החזרה המקוריים, תוכן המשחקים והגדרות המחזק לא שונו.

הלחיצה ממתינה לעדכוני Svelte ול־`SettingsForm.saveProfile()`, הכוללת טיוטה ממתינה ושמירה שכבר בעיצומה. רק אחרי הצלחה מופעל `location.assign('/')`, באותו טאב ובאותו origin. בכשל נשארים במסך, הטיוטה נשמרת ומוצגת הודעת השגיאה הקיימת; ניתן לנסות שוב. בזמן השמירה הכפתור מושבת. הוא בגובה 44px לפחות ובסגנון משני של מסך המורה.

### בדיקות ופריסה

52 בדיקות מסך ההגדרות עברו, מהן 14 חדשות להצגה/הסתרה לפי base, אי־הסתמכות על referrer, שמירה מושהית ועריכה נוספת במהלכה, כשל שמירה וניסיון חוזר, וכשל אחסון שחוסם יציאה. כל 619 בדיקות הקיט עברו (skip אחד ותשע todo קיימות). check של הקיט, check ושתי בניות בכל ששת המשחקים עברו. בפורטל יש מצב בנייה יחיד: check, בנייה ו־11 בדיקות proxy עברו. Svelte MCP נקי בכל שמונת רכיבי Svelte ששונו. המקורות נשארו זהים למניפסט הבנייה לאורך הבדיקות.

נפרסו רק ששת פרויקטי `lg-*` ו־`learn-games/integration`. ניסיון פרסום הלוטו הראשון נכשל ב־Cloudflare עם Unknown internal error; ניסיון חוזר של אותה בנייה הצליח. היסטוריית הכשל נשמרה בנפרד. אין פריסה לייצור או מיזוג ל־dev/main, וחתימות HTML של שבע כתובות ייצור נותרו זהות לפני ואחרי.

ב־Fully במכשיר `10.90.90.9` נפתח כל משחק מהפורטל ונכנסנו להגדרות במחוות AdminGate אמיתית, ללא עקיפה. בכל השישה הכפתור החזיר לשורש הפורטל באותו טאב, מניין הטאבים נשאר אחד, וזהות הפרופיל הפעיל ומשך המחזק נשמרו. ב־Wordys הכניסה להגדרות היא במסך בחירת המדפים אחרי "התחל"; ניסיון ההרנס הראשוני שחיפש גלגל במסך הפתיחה נשמר כהיסטוריה, וחמש הבדיקות שעברו לא חזרו ללא צורך. אין כפתור חדש במסכי התלמיד. בסיום נשאר רק פורטל האינטגרציה וכתובת הפתיחה שלו. לא נגענו ב־10.90.90.18 או בהגדרות מכשיר/חומת אש. שער 3 נשאר סגור.

הראיות מחוץ לריפו ב־`orchestrator-tasks/learn-games-integration-20261125/settings-return-portal/`: `candidate.json`, `validation.json`, `deployment.json`, `native-qa.json`, `device-final.json` וקטלוג התמונות. צילומי הקבלה נפתחו בפועל; צילום failure הוא מסך הפתיחה ההיסטורי של Wordys, ואינו כשל מוצר.

- [failure.png](https://drive.google.com/file/d/18cz2dJXTX-I323o4L1w_fxUFqjKoNsF4/view?usp=drivesdk) — SHA-256 `bcd20513e31405b480fbe6104db2251ebb193008be1c798af99006244c8825ff`
- [final-portal.png](https://drive.google.com/file/d/1dtLYfLqvc8sRIyfby6veobO0AiICfosI/view?usp=drivesdk) — SHA-256 `fb23e89139269e4576499dff87ced1245740415c35eb4b71b6ea1010bdba5643`
- [passcode-settings-return-action.png](https://drive.google.com/file/d/1o07VaJAINu3GABvZ1I_91ulZXpv_vpYm/view?usp=drivesdk) — SHA-256 `5708417edd56804f67bb2c130adefbb7313fdd30294e896dfa750fd9b3c62c6c`

## 2026-12-02 17:27 +0200 — S11: טיימר גלוי וסרטון Drive ב־Fully

OverlayTimerPage משתמש בגובה screen.height ומעדכן CSS בסיבוב, בענף תיקון נפרד עם מבצע ומאמת. בדיקות הקיט605+7ממוקדות, check/TypeScript ושש בניות root/LG עברו. פרס Clock אמיתי במכשיר10.90.90.9 הראה עיגול וספירה לפני/אחרי סיבוב; root800→1280→800, ללא שינוי אחוזי מיקום או מנגנון. שתי ריצות native עצמאיות עברו12/12. קשת שמאל חלקית לאורך בהגדרת6% הקיימת מתועדת כמגבלת מיקום; הספרות גלויות.

שבעת קובצי env המורשים הועתקו0600 לאחר git check-ignore. ארבע אפליקציות קוראות envDir מהשורש ולכן ההעתקה ל־app לא הספיקה; נבנו שוב עם משתני כל אפליקציה בתהליך, ונוכחות המפתח אומתה בבנייה וב־JS המוגש בלי פלט ערך או query. סרטון המחזק בפעולת1234 אמיתית קיבל רשימה200 ומדיה206,1280×720,readyState4 וזמן מתקדם. תיקיית הפרופיל הקיימת מכילה2סרטונים; תיקיית ברירת המחדל החדשה הוחזרה בנפרד עם3. תיקוני הריתמה (המתנה לשמירה, ספירת קבצים לפי התיקייה שנבחרה, dumpsyswindow) והיסטוריית הכשלים נשמרו.

פורטל382c7fa4 וששת lg נפרסו לאינטגרציה בלבד, עם פריסות השלמה לארבע הבניות המתוקנות.15חתימות ייצור נשארו זהות ל־S0. find-letter מסתיר שדה תורות ב־CSS באישור מפורש; לוטו דרך hideTurnsPerReward; passcode/sort/train/wordys מציגים ושומרים. חוב עתידי בלבד: להעביר גם find-letter ל־prop המשותף. אין מיזוג dev/main, פריסת learn-games לייצור, גישה ל־violate9 או פריסת Wordys הישן; אלה נשארים אצל אבי ובשער3.


## 2026-12-01 09:31 +0200 — סיכום S10 ובדיקת Fully במכשיר המעבדה, שער 3

כל חמשת נושאי S10 מוזגו לאינטגרציה; ראש קוד המוצר895cf62 נבדק ב־29 פקודות שכולן הסתיימו0: check ושתי בניות בכל משחק, יחידות המשחקים, קיט ופורטל. יחידות משחק6/56/141/13/36/46; proxy11. ריצת הקיט המלאה האחרונה598pass,1skip,9todo רלוונטית לקוד זהה ולכן לא חזרה. נפרסו ששת פרויקטי LG ופורטל learn-games/integration בלבד, פריסת פורטלa60ba42d. 15כתובות הייצור נשארו ב־SHA של S0. אין פריסה לייצור הישן או מיזוג dev/main. המטריצה החיה16 תבחינים בהיקף מוגדר; אין טענת חמישה שדות גלויים: find-letter מסתיר את הסף כבר בבסיס, והחריגה אושרה מאז לשימור: find-letter נשאר מוסתר ב־CSS; מעבר עתידי ל־hideTurnsPerReward הוא חוב בלבד. הודעות Drive חסר נשארות מפורשות כ־consoleErrorsOk:false.

ב־S11 הותקן Fully EMM1.61.3 במכשיר kiosk-dev-android10.90.90.9 בלבד, לפי provision.sh והגדרות main עם APK SHA מאומת, device owner, JavaScript Interface ו־Web Overlay. זיהוי GOT IT נכשל בסקריפט; ההרשאות הושלמו בממשק ו־REST אומת. הסיסמה נשמרה בזיכרון/ב־RAM ללא פלט. ארבעה תרחישי קבלה עברו: שישה משחקים ו־window.fully, רשימת13אפליקציות אמיתית, פרופיל B משותף ב־passcode/lotto עם Clock40s, והקלטת Ka.mp3 מה־CDN200. טיימר אחרי פרס אמיתי נכשל חזותית: חלון ותוכן1px. CSS זמני לגובה המסך הוכיח את הסיבה והוסר; לא תוקן מוצר. סרטון Drive חסום בגלל מפתח בנייה חסר, src ריק ו־time0; URL ציבורי אבחוני נפרד נכשל ב־ORB. אין טענת codec או שמיעה בחומרה.

Fully נשאר מותקן ובעל המכשיר עם startURL ועמוד נוכחי באינטגרציה; פרופיל הניסוי נשאר. טאבים, APK/שרת הגדרות זמניים, ADB forward ומנהרות נוקו. אפליקציית Fully הותנעה מחדש להסרת מצב אבחוני; המכשיר, שירותים וקונטיינרים אחרים לא אותחלו, אין nftables או מגע ב־10.90.90.18. Chrome הפרטי9274 ו־12תהליכיו נסגרו;9222 נשמר. עשרת עצי S10 נוקו אחרי התאמת דלתות למניפסט ושמירת snapshots, ותלויות root המקוריות הוחזרו עם digest מלא זהה. הרנבוק עודכן ונדחף ל־main של ריפו התיעוד בלבד, ראש9756a1fd, אחרי kb-hygiene.

דוח המשימה REPORT.md ו־artifacts/s11-final.json מסמנים היקף ביצוע הושלם, אך לא מוכנות לייצור: רשומה היסטורית זו קדמה לאישורי ההמשך: תיקון overlay אושר ומפתח Drive נמסר, וחריגת find-letter אושרה לשימור. תוצאות ההמשך ברשומת2.12 בראש היומן. כלי ייצוא Wordys נבדק באינטגרציה; הפעלתו בדומיין הישן עדיין דורשת פריסת root מאושרת דרך violate9. אין ביצוע שער 3 מתוך הצלחת בניות או בדיקות חלקיות. רשומה זו היא תיעוד בלבד; קוד המוצר שנבדק נשאר895cf62.

## 2026-12-01 08:35 IST — אימות העברת תוכן Wordys (S10.4)

46 בדיקות השרת ו־check עברו. המתזמר הריץ ארבע בדיקות בדפדפן אמיתי מול IndexedDB ו־localStorage: סבב תמונה/תוכן/בחירות, ביטול טרנזקציה ושחזור בכתיבה חלקית, וזיהוי שינוי מאז התצוגה המקדימה. המאמת העצמאי עבר 19 תבחיני ממשק באינטגרציה: העלאת PNG צבעוני 64×64, ייצוא, גיבוי לפני החלפה, מחיקת התוכן באמצעות החלפה מאושרת וייבוא חוזר. בתי התמונה וזהות SHA נשמרו ב־IDB, בייצוא ולאחר הייבוא; התמונה פוענחה עם naturalWidth=64 ונצפתה. נשמרו גם בחירות ותמונות יתומות. קלט פגום וביטול לא שינו תוכן. שלוש הורדות נקשרו ל־GUID מדויק ונקראו כקובצי JSON, ללא בחירת קובץ מקרי. ארבעת צילומי הסיום נצפו.

ניסיונות harness קודמים תועדו בנפרד: נתיב הורדה מרוחק/סלקטור מחיקה ותזמון, ובהמשך PNG בדיקה פגום שלא הוכיח פענוח; אין שינוי מוצר בעקבותיהם. Vitest סיים ארבע בדיקות וקוד יציאה 0 עם הודעת השהיית סגירה של הכלי; תהליך ההעברה והפורט הזמני נסגרו ונבדקו. בניות root/LG עברו ופריסת lg-wordys/main היא 42e2e511. הדפדפן אינו מאשר שמירת גיבוי בפועל בדיסק ואחסוני LS/IDB אינם טרנזקציה משותפת מול קריסת תהליך; מגבלות אלה מתועדות. אין העברת נתוני משתמש מדומיין הייצור הישן, ואין פריסה אליו: נדרש אישור אבי דרך violate9. יומנים אלה עודכנו אחרי QA; מניפסט הבנייה ההיסטורי נשמר.

## 2026-12-01 08:16 IST — אימות הסתרת שדה המחזק בלוטו (S10.2)

לוטו מעביר hideTurnsPerReward=true; ברירת המחדל false והטופס הוותיק נשמרו. בניות root/LG עברו ופריסת lg-lotto/main היא 7fb8820f בלבד. המאמת העצמאי עבר 38 בדיקות מסך ו־40 בדיקות לוטו, ושני check ללא שגיאות. באינטגרציה 13 תבחינים עברו: שדה הסף והתווית/ההסבר חסרים בלוטו, סף totalRounds נשמר, ושמירת משך 42s ו-reload משמרים סף מוסתר 9 בפרופיל B. הבדיקה הראשונית אימתה קיום שדה ב־DOM בשאר חמשת המשחקים, ועריכה ושמירה ב־passcode; אין מכך הוכחת נראות בחמשתם. בסיכום שש הבניות הסופיות נמצא שהשדה ב־find-letter מוסתר ב־CSS קיים גם בבסיס43dbe7b. ארבעת האחרים עברו עריכה/reload. החריגה מתועדת ב־s10-final-six-hidden-diagnostic.json ואושרה מאז לשימור, בלי להסיר CSS מהמשחק. חמש הבניות האחרות היו לפני שינוי prop זה וייבנו/ייבדקו יחד בסיום S10, בלי טענת אימות שש בניות כעת. בקיט המלא עברו 598 בדיקות, skip אחד ו־9 todo; ניסיון ראשון נכשל רק בגלל tsconfig שנוצר ב-kit-test-screen, וניסיון שני אחרי sync עבר ללא שינוי מוצר. קוד המשחק והמחזק ללא שינוי. צילום הלוטו נצפה; שלושת היומנים עודכנו אחרי QA, הקוד זהה למועמד הבנייה.

## 2026-12-01 08:05 IST — אימות נכסי Wordys בבאקט הכללי (S10.3)

כל143 האובייקטים הועתקו תחת apps/learn-games/wordys-game ב-tzlev-static; root והמאמת העצמאי השוו SHA-256, בתים, MIME ו-CORS דרךAPI ו-CDN. מטא-נתוני באקט המקור143/143 זהים וללאשינוי CORS או הדומיין הישן. שינוי הקוד הוא כתובת בסיס יחידה; כל הנתיבים היחסיים נשמרו. check עבר אצל המבצע והמאמת, עם9 אזהרות קיט קיימות. בניות root/LG עברו ונפרס lg-wordys/main כ־918c93a9 בלבד. באינטגרציה המאמת ראה142/142 נכסי מניפסט בתחילית החדשה ב-2xx (אודיו יכול206), אפס404 ואפס בקשות לדומיין הישן; תמונת תפוח והקלטת apple.wav נטענו, HTMLAudio התקדם עד1.210958s ללא WebSpeech. צילום נצפה ואין טענת שמיעה בחומרה. האובייקט ה-143 friend_f.png אינו במניפסט הקיים ונשמר בהעתקה; אין שינוי בתוכן. יומנים עודכנו אחרי QA; אימות קומיט יירשם בתוצר המשימה לפני מיזוג לאינטגרציה.

## 2026-12-01 07:58 IST — אימות שם הפרופיל בעברית (S10.5)

שם פרופיל חדש נוצר בעברית מתוך קובץ השפה; שם ישן מדויק Default Profile ממופה רק בתצוגה. המאמת העצמאי עבר65 בדיקות ממוקדות,4todo קיימות, check ו-tsc. בבניית passcode LG עם הקיט הסופי נפרס85132db5 לאינטגרציה;14 תבחיני דפדפן עברו: בורר/תחום/סימון/כותרת המחזק בעברית, שם מותאם ללא שינוי, השם הישן נשמר ב-localStorage ופרופיל חדש נשמר בעברית. ייבוא/ייצוא אמיתי אומת ביחידה; מסך זה אינו מציע כפתור ייצוא ולכן בדיקת הדפדפן אינה מוצגת כבדיקת export API. בדיקות ובניות ששת המשחקים יבוצעו בסיכום S10 המשולב. אין שינוי בנתוני פרופיל ישן או במפתח האחסון. שני היומנים עודכנו אחרי QA; הקוד זהה למועמד הבנייה.

## 2026-12-01 07:56 IST — אימות הקלטת CDN באינטגרציה (S10.1)

בניות root ו-LG ללא קובץ env עברו; נפרס lg-find-letter/main כ־1767c9e8 בלבד. המאמת העצמאי עבר check ושלוש בדיקות TTS, ולחץ על "השמע שוב" באינטגרציה: Ka.mp3 מה-CDN חזר200, ניגון HTMLAudio אמיתי התקדם ל־0.118609s מתוך0.64s, ללא WebSpeech וללא שגיאת מדיה. צילום המשחק נצפה; אין טענת שמיעה ברמקול. ניסיונות harness קודמים נשמרו: מדידת play ראשונה לפני התקדמות הזמן ומחיקת IndexedDB חסומה; הריצה הסופית מנקה את store בעסקה ומודדת ניגון. הקוד נותר זהה למועמד הבנייה; שני יומני הפיתוח עודכנו אחרי QA. אימות התאמת הקומיט יתועד בתוצר המשימה לפני מיזוג לאינטגרציה.

## 2026-11-30 00:42 IST — בדיקת האינטגרציה הכוללת ושער 2

הושלם היקף S0–S9 המאושר: ששת המשחקים נפתחים מאותו דומיין, עם GameSettingsPage/SettingRow, מיגרציה ודריסות פרופיל. נבדק ראש המוצר `92db3e3`; כל 30 פקודות הבדיקה הסדרתיות עברו: check ושתי בניות בכל משחק, יחידות שרת, בדיקות הקיט והפורטל. בקיט עברו 572 בדיקות עם skip אחד ו־9 todo קיימים; במשחקים עברו 6/53/141/13/36/19 וב־proxy עברו 11. כשל יחידת הרכבת הישן תוקן ב־S7 ואינו נשאר כחסם.

root ומאמת Cursor עצמאי הריצו כל אחד 41 תבחינים בדפדפן פרטי: שש פתיחות מהפורטל, הגדרות ורענון תחת base, פרופיל ב׳ משותף ל־passcode ולוטו, turnsPerReward=9, דריסות משחק נפרדות, וחזרה לפרופיל א׳. אומתה הפצת תצורת המחזק; מוני המשחק המקומיים כגון totalRounds/wordsPerBooster נשארו כחוב שהוגדר בבריף, ואין טענת פרס וידאו אמיתי או סף אחיד. מחוץ ל־Fully טיימר האוברליי מפנה לשורש ומוסתר בהגדרות. 15 כתובות הייצור הישנות נשארו 200 ו־HTML זהה לבסיס S0, גם בבדיקה עצמאית.

דוח המשימה החיצוני כולל לפני/אחרי לכל ששת המשחקים, ראיות ומגבלות. תוכן Wordys המקומי לא הועבר מהדומיין הישן; נדרש פתרון לפני קידום. Fully בטאבלט, סרטון Drive אמיתי ושמיעת TTS בחומרה לא אומתו. באודיט ללא env נמצא שקוד TTS הקיים ב־find-letter אינו מגדיר כתובת CDN כברירת מחדל, ולכן נופל ל־WebSpeech למרות שההקלטות עצמן זמינות ונפענחות; הפונקציה זהה לבסיס S0 ולא שונתה. התיקון המוצע הוא fallback לכתובת הבאקט, ללא שינוי המפתח הנפרד של הגדרות TTS.

מאמת S9 נתן PASS להיקף האינטגרציה בלבד. סוכני S4–S8 ועציהם נאספו ונסגרו; מאמת S9 ייאסף לאחר התאמת רשומת התיעוד הסופית. שרת ומנהרת המוקאפים נסגרו וקובציהם נשמרו. Chrome הפרטי, צאצאיו, פרופילו הזמני ומנהרת SSH נסגרו מול רשומות בעלות; דפדפן הפורטל לא נסגר. ממתין שער 2: אין מיזוג ל־dev/main, פריסת learn-games/main, DNS או שינוי בפרויקטי הייצור הישנים.

## 2026-11-30 00:33 IST — קישור Wordys מפורטל האינטגרציה

אחרי מיזוג מקור186d410 ו־PASS עצמאי עם התאמת34נתיבי קומיט, href של Wordys מפנה ל־/games/wordys/. devHref ויתר קישורי הפורטל נשמרו. check,11 בדיקות proxy ובניית הפורטל עברו; הפריסה מוגבלת ל־learn-games/integration. קישור הייצור המקורי נשאר ברשימת בסיס ההשוואה, ואין פריסתmain, שינויDNS או העברת תוכן Wordys. בדיקה חיה של חלון המשחק תושלם לאחר הפריסה ותתועד בתוצרי S8/S9.

## 2026-11-30 00:30 IST — השלמת שילוב Wordys בפלטפורמה

13 שדות הגדרות בגרסה4 עברו ל־defineGameSettings ולמסך GameSettingsPage/SettingRow בתוך מעטפת הניהול הבהירה המקורית. המיגרציה משמרת showWord, false ואפס; הידרציה סינכרונית ומינוי שדות מונעים כתיבה חוזרת ושינוי תלות האפקטים של המשחק. האתחול משותף וממתינים לו גם כשהמחזק כבוי. /admin/settings מפנה307 ל־/settings תוך שמירת base ושאילתה; נתוני השרת ותוכן המדפים, המילים, התמונות, בחירות ו־IndexedDB לא שונו.

סמלי הממשק הוחלפו ב־SVG מהקיט עם משבצות גליף מתאימות. שתי הבניות root/LG ו־check עברו, וכן19 בדיקות server וסקירת מאמת עצמאית. root אימת33 תרחישי הגדרות; המאמת33+7משחק+7אודיו. בלכידה סופית12סצנות בשני גדלים נבדקו22,720מדדים:22,717זהים, שני שינויי display פנימיים לגביע והפרש עיגול1px בכפתור ניהול מתועדים כחריגיSVGטכניים. כל24צילומי הסיום נצפו בפועל בידי המבצע ובידי המאמת; אין טענת pixel identity למסך המורה או לציור הסמלים. אודיו UI0.5/0.3 והקלטת תפוח נוגנו בפועל ב־HTMLAudio מה־CDN ללאenv, ללא טענת שמיעה ברמקול או TTSחומרה.

הפריסה הוגבלה ל־lg-wordys/main (`fede1c38`), דרך /games/wordys/ באינטגרציה. תוכן מקומי של Wordys לא הועבר מהדומיין הישן; זו דרישה נפרדת לפני שער2. כשל ההתקנה הראשוני עקב דיסק מלא וחבילת UUID חלקית תוקן בתלויות עץ המשימה בלבד, ואינו כשל מוצר. קישור הפורטל ישתנה לאחר מיזוג מקור זה לאינטגרציה; אין פריסה לייצור הישן או מיזוג ל־dev/main.

## 2026-11-29 23:53 IST — סמלי קופסה, עריכה ומחיקה ל־Wordys

נוספו BoxIcon, PencilIcon ו־TrashIcon עם size/class/currentColor/aria-hidden בחוזה האייקונים הקיים, וייצוא ישיר מהקיט. הם מחליפים סמלי ממשק ב־Wordys; אין שינוי באחסון, בברירות מחדל או בלוגיקת המחזק. check של הקיט,14 בדיקות SSR ו־MCP בשלושת הסמלים עברו. כדי להימנע מעותק dependencies נוסף בזמן מחסור דיסק, עץ המקור משתמש בקישורים לקריאת תלויות root המותקנות; קובצי הקוד עצמם מבודדים בענף משלו. מאמת עצמאי סוקר את החתימות והקומיט; רינדור המידות נבדק בהמשך בצילומי Wordys, ולא מוסק מ־SSR.

## 2026-11-29 23:53 IST — שימור משבצת סמל בבועת ההצלחה

בצפיית המבצע המאוחרת זוהתה בועת הוראה צרה יותר; מדידה אישרה הפרש12.1875px בגלל רווח ומשבצת גליף. נוספו רק רווח טיפוגרפי מפורש ורוחב1.25em למשבצת SVG של החגיגה. לא השתנו לוגיקה, הקראה, פריסה אחרת או האנימציות. check ובניות root/LG עברו ו־MCP נקי אחרי החלפת אינטרפולציית רווח בישות HTML תקנית. באימות חי בשני הגדלים24 תבחינים עברו; הפרש הרוחב שנותר0.0625px מיוחס לגליף SVG מול emoji, עם עיגול offset של עד1px. המאמת סקר את הדלתא והריץ check של הרכבת. הפריסה מוגבלת ל־lg-train-addition/main; התאמת קומיט עצמאית לפני מיזוג לאינטגרציה בלבד. אין טענה ש־3400 המדדים הקודמים כללו את בועת ההנחיה; המדידה הממוקדת נשמרת בנפרד בתוצרי S7.

## 2026-11-29 23:39 IST — קישור רכבת החיבור מפורטל האינטגרציה

אחרי מיזוג S7 ל־platform/games-integration, קישור המשחק מפנה ל־/games/train-addition/. קישור devHref המקורי נשמר. שינוי זה מאושר לפריסת learn-games/integration בלבד; אין פריסת main או שינוי בפרויקט המשחק הישן. check של הפורטל,11 בדיקות proxy ובניית הפורטל עברו; הראיות בתוצרי S7. פריסת preview תבוצע לאחר הקומיט.

## 2026-11-29 23:37 IST — רכבת החיבור בהגדרות משותפות ושימור העיצוב המקורי

רכבת החיבור עברה ל־defineGameSettings ולמסך GameSettingsPage/SettingRow, עם 11 שדות בגרסה6 ומיגרציה סינכרונית מהמפתח train-addition-settings. נשמרו ברירות המחדל, false/0, איפוס cooldown של גרסאות מוקדמות ו־autoBoosterLoop. כללי ופרופיל שומרים דריסות חלקיות; המחזק מאותחל פעם אחת גם כשהוא כבוי במשחק, והטופס נוצר רק לאחר האתחול. פאנל המורה נשאר בהיר ובאותו סדר וקיבוץ. כל ניווט ונכס מקומי עוברים דרך base/assets, ובניית השורש נשמרת לצד LG_BUILD.

מכונת המשחק זהה בבתים לבסיס5c81aff. הבית, לוח1–10, הרכבת, הקרונות, ההוראות, מד המחזק, משובי ההצלחה/טעות ואנימציות הכוכבים נשמרו; סמלי ממשק הוחלפו ב־SVG מהקיט עם משבצות גליף לפי המדידות המקוריות. root השווה3400 מדדי פריסה/סגנון בשני גדלים לאחר סיום מעברי CSS: כל המדדים עברו, עם חריגי יישום פנימיים ליישור SVG והפרש עיגול של1px בכותרת הבית בגודל1097. אין טענת זהות פיקסלים של ציור הסמלים. שבע תמונות מקוריות שהיו זמינות בייצור אך חסרות בגיט שוחזרו בבתים זהים ועם חריגי ignore מפורשים; אין תוכן לימודי חדש.

כשל יחידת המחזק הקודם תוקן בגבול הבדיקה: await ל־selectAnswer ו־readable צר במקום IO של boosterService.config. נבדקים סף פרס, סיום הקראה, סוף שלב ו־cooldown בלי שינוי לוגיקת המשחק ובלי השתקת דחיות. כל36 בדיקות settings/gameState/TTS עברו; check בששת המשחקים ובניות root/LG עברו. מאמת עצמאי בדק את המקור ואת התוצר בדפדפן פרטי, כולל פרופילים, שמירה מיידית, כשל אחסון/ניסיון חוזר, TTS, וצפייה בתמונות.

כל42 הקלטות הקול המקומיות החזירו404 גם בייצור הישן, ולא נמצאה להן תיקייה ייעודית ברשימת R2 שנבדקה. נשמר מסלול TTS הקיים עם דגל פנימי ו־guard למניעת preload חסר; voiceEnabled=true והטקסטים/הרצפים נשמרו. root בדק9 תבחיני IO בדפדפן עם SpeechSynthesisUtterance אמיתי והשלמת דיבור מדומה; משוב ההצלחה המתין לסוף הרצף. צלילי UI מהבאקט המשותף נשמרו בעוצמות0.5/0.4 ונבדקוHTTP+AudioContext ללא env. אין העתקות אודיו לריפו ואין טענת שמיעה בחומרה או בדיקת Fully במכשיר.

פריסה רק ל־lg-train-addition/main, בנתיב https://integration.learn-games.pages.dev/games/train-addition/ . כל15 כתובות הייצור נשארו200 ו־SHA זהה לבסיס. שדות inputMode/maxWrongAttempts קיימים אך אינם משנים את המכונה המקורית; לא הורחב היקף לתיקונם. וידאו Drive אמיתי, מעבר תוכן Wordys וטאבלטים נשארים מחוץ לאימות הנוכחי. התאמת קומיט עצמאית נדרשת לפני המיזוג; מיזוג רק ל־platform/games-integration, ללא dev/main או פריסת פורטל לייצור.

## 2026-11-29 23:11 IST — סמלי רכבת ושריר לממשק המשחק

נוספו `TrainIcon` ו־`BicepsIcon` באותו חוזה size/class/currentColor/aria-hidden של סמלי הקיט. הם מאפשרים להחליף את סמלי הכותרת והעידוד ברכבת החיבור ב־SVG, תוך שימור המעטפות, המידות והאנימציות של המשחק. אין שינוי ב־API ההגדרות, במכונת המשחק, בברירות המחדל או באחסון.

check של הקיט עבר,14 בדיקות shell SSR קיימות עברו ו־Svelte MCP נקי בשני הרכיבים. המאמת העצמאי אימת שלוש חתימות והריץ check ו־14 בדיקות SSR — PASS סטטי. הרינדור בגודל המקורי ייבדק בצילומי המשחק אחרי החיבור; אין כאן טענת בדיקת דפדפן לאייקונים מתוך SSR. התאמת הקומיט והבדיקות הרחבות מתועדות בתוצרי S7 לפני המיזוג.

## 2026-11-29 22:59 IST — קישור מיון הכרטיסים מפורטל האינטגרציה

אחרי מיזוג S6 ל־`platform/games-integration`, קישור המשחק מפנה ל־`/games/sort-cards/`. לא נוסף `devHref`, שלא היה קיים למשחק; יתר הקישורים נשמרו. check של הפורטל,11 בדיקות proxy ובניית הפורטל עברו; הראיות נשמרו בתוצרי S6 לפני הקומיט ופריסת preview. הפריסה מאושרת רק ל־`learn-games/integration`, ללא שינוי בפרויקט המשחק הישן או בפורטל הייצור.

## 2026-11-29 22:46 IST — מיון כרטיסים בהגדרות משותפות, ללא שינוי לוח המשחק

מיון הכרטיסים משתמש ב־`defineGameSettings` עם מיגרציה סינכרונית של תשעת השדות מ־`sort-cards-settings`, דריסות חלקיות ואיפוס דרך `GameSettingsPage`/`SettingRow`. הפאנלים הבהירים, סדר ההגדרות, התוויות והתוכן הפדגוגי נשמרו. הבית, הלוח, הכרטיסים, המשוב וארבע אנימציות הכוכבים נשמרו; סמלי פעולה הוחלפו ב־SVG מהקיט באותו מקום. בורר הנושא בבית שומר לפרופיל הפעיל כאשר תצוגת הפרופילים מופעלת, ולברירת המחדל כשאינה מופעלת. המחזק מאותחל פעם אחת גם כשהוא כבוי במשחק; טעינה ישירה של ההגדרות מוגנת בהמתנה לסיום האתחול.

צלילי הצלחה ושגיאה מפנים ל־CDN המשותף לפי תבנית find-letter, עם ברירת מחדל `https://static.tzlev.ovh/shared/sounds/` וללא תלות ב־`.env`; העוצמות 0.5/0.4 נשמרו. שני הנכסים נטענו ופוענחו ב־AudioContext בדפדפן. אין קובצי סאונד חדשים בריפו; ההעתקה המקומית הזמנית בוטלה לפי הנחיית אבי. גם הפניית favicon חסרה תוקנה לנכס SVG קיים. מכונת המשחק ותוכן החבילות זהים למקור.

check ו־13 בדיקות Bun עברו; Svelte MCP נקי ברכיבים ששונו, לצד המלצות אפקטים קיימות שלא שוכתבו. בניות root/LG עברו מול המניפסט הסופי, ו־check/build של ששת צרכני הקיט עברו אחרי רענון frozen של תלויות root. root בדק32 רגרסיות ו־1536 השוואות פריסה/סגנון בשני גדלים, כולל מד ההתקדמות, כולן עברו; המאמת בדק בדפדפן עצמאי34 רגרסיות,11 בדיקות צילום ו־1024 השוואות תלמיד, וכן טעינה ופענוח של שני הצלילים. יישור ה־SVG בכותרת הבית ובמשובים הותאם לפי מדידות המקור, בלי לשנות אנימציות. אין טענת זהות פיקסלים של ציור האייקונים.

בצפיית התמונות התגלתה תווית מד התקדמות שהוסתרה עקב utility בשם `hidden` בגיליון Tailwind מאוחר; תיקון קיט נפרד ומאומת העביר את כלל התצוגה ל־CSS ממוקד באותה נקודת שבירה64rem. לאחר הפריסה אומתו42 בדיקות מעל ומתחת לסף, כולל תצוגת התווית ואורך המסלול מול המקור. check/build של ששת המשחקים עברו שוב בעקבות תיקון הקיט. ההרצות הקודמות שלא מדדו את המד לא מוצגות כאישור חזותי מלא.

הפריסה בוצעה רק ל־`lg-sort-cards/main`, בנתיב https://integration.learn-games.pages.dev/games/sort-cards/ . כל15 כתובות הייצור נשארו200 ובתים זהים לבסיס. שמיעה בחומרה, הקראות TTS במכשיר, וידאו Drive אמיתי ו־Fully בטאבלט אינם מאומתים. אין מיזוג ל־dev/main או פריסת הפורטל לייצור. התאמת הקומיט והצילומים שנסקרו נשמרים בתוצרי S6 לפני המיזוג.

## 2026-11-29 22:51 IST — שימור כיתוב מד ההתקדמות מול CSS מאוחר

כיתוב `ProgressWidget` שומר על אותה התנהגות תגובתית: מוסתר מתחת ל־64rem ומוצג החל מ־64rem. כלל התצוגה עבר מהצירוף `hidden lg:block` ל־CSS ממוקד של הרכיב, כדי שלא יידרס בידי utility בשם `hidden` מגיליון Tailwind נוסף שנטען אחריו. המאמת שחזר בדפדפן label קיים ב־DOM, media תואם, display:none ומסלול254px לעומת237.5px במקור. אין שינוי ב־props, בחישוב ההתקדמות, בצבעים, במידות המעטפת או בסף התצוגה.

check של הקיט עבר,14 בדיקות shell SSR קיימות עברו ו־Svelte MCP נקי. ההרצה הראשונה של SSR השתמשה בשם קובץ שגוי ולא נחשבת בדיקה; ניסיון ממוקד עם הנתיב הקיים עבר. מאמת עצמאי אימת את חתימת הקובץ והריץ check — PASS סטטי. בדיקות התאימות של ששת המשחקים, בדיקת הפריסה בפועל בגדלים מעל ומתחת לסף והתאמת הקומיט נשמרות בתוצרי S6; אין טענת אישור חי לתיקון לפני הפריסה. ייבוא Tailwind כפול נותר חוב נפרד, ללא ניקוי עיצוב רוחבי במשימה הזאת.

## 2026-11-29 22:24 IST — סמל אופציונלי בכותרת מסך ההגדרות

`GameSettingsPage` מקבל `titleIcon` מסוג Snippet כאפשרות נוספת בתוך הכותרת הקיימת. הדבר מאפשר למיון הכרטיסים לשמר את גלגל השיניים המקורי בכותרת כ־SVG; ברירת המחדל ושאר הצרכנים נשארים ללא סמל נוסף. אין שינוי בנתוני ההגדרות, בשמירה, בפרופילים או בגאומטריה של הדף.

check עבר,24 בדיקות מסך ההגדרות עברו ו־Svelte MCP נקי ברכיב וב־fixture. נוספה בדיקה שמוודאת סמל דקורטיבי בתוך H1, כותרת טקסטואלית נגישה אחת ושמירת ההתנהגות ללא prop. בדיקות המאמת והתאמת הקומיט מתועדות בתוצרי S6 לפני המיזוג; אין טענת פריסה מתוך בדיקת היחידה.

## 2026-11-29 22:16 IST — סמלי SVG ותוספת סמל אופציונלי לכותרת הפתיחה

נוספו `StarIcon`, `SparklesIcon`, `TrophyIcon`, `PartyPopperIcon`, `ArrowRightIcon` ו־`FoldersIcon` באותו חוזה size/class/currentColor/aria-hidden של הקיט. הם מיועדים להחלפת סמלי הממשק של מיון הכרטיסים בלי להסיר אנימציות או לשנות את המראה המקורי. `StartScreen` מקבל `titleIcon` מסוג Snippet כאפשרות נוספת בתוך H1 לפני הכותרת; צרכנים שלא מעבירים אותו שומרים על הממשק הקיים. אין שינוי באחסון או בלוגיקת המשחק.

check של הקיט עבר ו־14 בדיקות SSR של ה-shell עברו, כולל כותרת עם סמל ושימור הכפתור והכותרת הנגישה. Svelte MCP נקי בשבעת רכיבי המקור הסופיים; ההצעה על string literal מיותר תוקנה ונבדקה שוב. מאמת עצמאי אימת תשע חתימות והריץ check ו־14 בדיקות SSR — PASS. התאמת הקומיט מתועדת בתוצרי S6 לפני מיזוג, ואימות הרינדור במשחק יושלם לאחר חיבור האפליקציה. אין כאן טענת פריסה או אישור חזותי מתוך SSR בלבד.

## 2026-11-29 22:01 IST — קישור הלוטו מתוך פורטל האינטגרציה

אחרי שילוב הלוטו בענף האינטגרציה, `href` שלו מפנה ל־`/games/lotto/`. לא נוסף `devHref`, שלא היה מוגדר לו, וקישורי שאר המשחקים נשמרו. check של הפורטל,11 בדיקות proxy ובניית הפורטל עברו. הפריסה מיועדת רק ל־`learn-games` בענף preview בשם `integration`; אין פריסת פורטל לייצור ואין שינוי בפרויקט הלוטו הישן. ראיות הסגירה והבדיקה החיה נשמרות בתוצרי S5 מחוץ לריפו.

## 2026-11-29 21:57 IST — לוטו בהגדרות משותפות, עם שימור מסך התלמיד

הלוטו עבר ל־`defineGameSettings`, מיגרציה סינכרונית מ־`lotto-game-settings`, דריסות פרופיל ואיפוס דרך `GameSettingsPage`/`SettingRow`. סדר קבוצות המורה והפאנלים הבהירים נשמרו; תיאור המצב נשאר מתחת לבורר, וגלישת סימון דריסה בתא צר תוקנה מקומית. כל ארבעת ספקי התוכן ובחירת הצירים נשמרו. אחסון UI פרטי הוסר, והמחזק מאותחל פעם אחת גם כשאינו מופעל במשחק. מסך התלמיד, המשובים, הלוח והניצחון נשמרו; סמלי אימוג'י הוחלפו ב־SVG באותו מקום. שמונה תמונות קריאה שקיימות בייצור וחסרות במקור שוחזרו בבתים זהים ונכללות כעת בבנייה נקייה.

check ו־141 בדיקות שרת עברו, וכן שתי הבניות root/LG. בדיקות התאימות של הקיט עברו check/build בכל ששת המשחקים. root בדק30 רגרסיות,15 בדיקות ספקים ו־302 השוואות DOM/סגנון; המאמת בדק בדפדפן עצמאי30 רגרסיות,4 ספקים ו־11 בדיקות משוב/ניצחון וצילומים בשני גדלים. נפרס רק `lg-lotto/main`; https://integration.learn-games.pages.dev/games/lotto/ . כל15 כתובות הייצור נשארו זהות לבסיס. תצורת Drive אמיתית ו־Fully לא אומתו; סף המשחק `totalRounds` נשמר כחוב נפרד מ־`turnsPerReward`. אין מיזוג ל־dev/main ואין פריסת הפורטל לייצור. התאמת קומיט לפני מיזוג מתועדת מחוץ לריפו.

## 2026-11-29 21:31 IST — אייקונים לסמלים הקיימים בבוררי הלוטו

נוספו שמונה SVG משותפים: קלפים, זיכרון, פלטת צבעים, אותיות, צורה, ספר, קשת ועיגול. הם מחליפים סמלי אימוג'י קיימים בבוררי מצב המשחק, סוג התוכן ומצב הצבעים, תוך שימור המשמעות והגודל המקוריים. ערכי המטא־דאטה של ספקי התוכן והתוכן הפדגוגי לא שונו. האייקונים משתמשים באותו חוזה `size`/`class` וב־`currentColor`/`aria-hidden` כמו שאר הקיט; אין שינוי לוגיקה, אחסון או תלויות.

check של הקיט עבר על המקור הסופי; Svelte MCP נקי בכל שמונת הרכיבים (שישה בסבב ראשון, שניים בדלתה סופית). מאמת עצמאי אימת תשע חתימות ואת דלתאות הקוד — PASS סטטי. הרינדור בבוררים ובמסך המשחק נבדק כחלק מהמשך S5, ואינו נטען מתוך בדיקות המקור בלבד.

## 2026-11-29 21:15 IST — סמלי מתנה ומצב משחק מהקיט

נוספו `GiftIcon` ו־`GamepadIcon` לרשימת האייקונים המשותפת, עם `size`/`class`, ברירת מחדל 24px, צבע נוכחי ו־`aria-hidden`. הם מיועדים להחלפת סמלי האימוג'י הקיימים בלוטו, באותו גודל ובאותו מקום, בלי לשנות את מסך הניצחון או את המשחק. אין שינוי ב־API ההגדרות, בלוגיקה או בתלויות.

check של הקיט עבר, Svelte MCP החזיר ללא ממצאים בשני הרכיבים, ומאמת עצמאי אימת שלוש חתימות ואת דלתת הייצוא — PASS סטטי. אימות הרינדור והגודל באתר יבוצע במסגרת S5; אין כאן טענת דפדפן או פריסה של האייקונים.

## 2026-11-29 21:07 IST — קישור find-letter מתוך פורטל האינטגרציה

אחרי שילוב המשחק בענף האינטגרציה, `href` של find-letter מפנה ל־`/games/find-letter/`. קישור `devHref` וכל יתר המשחקים נשמרו. check של הפורטל, 11 בדיקות proxy ובניית הפורטל עברו. פריסה תבוצע רק לענף preview בשם `integration` בפרויקט `learn-games`; אין פריסה לייצור או שינוי בפרויקט המשחק הישן. פרטי הפריסה והבדיקה החיה מתועדים בתוצרי S4 מחוץ לריפו.

## 2026-11-29 21:03 IST — find-letter בהגדרות משותפות ובנתיב האינטגרציה

המשחק משתמש ב־`defineGameSettings` כמקור אמת אחד, עם הידרציה סינכרונית, הגדרות ברירת מחדל לכל המשחק ודריסות חלקיות לפי פרופיל. הוסרו מסלולי fast-path, סינון stale והעתקת snapshot דרך effect. המיגרציות הקיימות ל־v6 נשמרו; המפתח הישן מועבר ונמחק רק אחרי שמירה, והגדרת המכשיר `find-letter-tts-settings` לא שונתה. `contentSelections` נדרס כשדה עליון שלם. עריכות ואיפוס מחזירים `Result` ומודיעים על שמירה רק בעקבות הצלחה מפורשת.

מסך המורה עבר ל־`GameSettingsPage`/`SettingRow`, תוך שמירת הרקע הבהיר, עמודה של 720px, סדר השדות וכרטיס המשחק היחיד. שני פקדי ההקראה נשארו נפרדים בתוך אותו כרטיס, וציר האותיות וציר הניקוד נשארו בכרטיסים נפרדים. פקדי המחזק והפרופילים מגיעים מהקיט. כותרת המשחק מוצגת דרך `title` לאחר תיקון הקיט הנפרד. נוספה מעטפת ממוקמת לצירי התוכן כדי שרכיבי sr-only לא ייצרו גלילה חיצונית.

מסך המשחק נשמר כמקור: הבזק הכרטיס בהצלחה, `CooldownOverlay` בטעות, פס הכותרת, המקשים, הגופנים, הפריסה והאנימציות. `game-state`, `Board`, `LetterCard`, TTS, צלילים ו־CSS המעטפת נשמרו בבתים. השינויים הטכניים הם ניווט דרך `base`, בנייה כפולה לשורש ול־`/games/find-letter`, ו־Promise אתחול משותף לכל המסכים. אין שינוי במפתחות תוכן, בתזמונים או בתדירות הפרס של לוחות×שאלות.

`check` עבר עם תשע אזהרות קיט קיימות. שכבת הנתונים נבדקה ב־53 בדיקות יחידה; קובצי הלוגיקה והבדיקות לא השתנו בסבב התצוגה האחרון. שתי הבניות הסופיות עברו ו־19 חתימות המקור תאמו לבנייה. נפרס רק `lg-find-letter/main`; קישור המשחק הוא https://integration.learn-games.pages.dev/games/find-letter/ . בדיקות השורש עברו: 30 רגרסיות, שמונה בדיקות מעבר state v2 עם שני פרופילים, ו־190 השוואות תצוגה למקור הנקי בשני גדלי מסך. המאמת העצמאי עבר 35 בדיקות חיות וצפה בשמונת הצילומים שלו; סגירת התאמת הקומיט נרשמת בתוצר המשימה לפני מיזוג. טענת חפיפה בשדות ארוכים בוטלה אחרי תיקון סלקטורים בבדיקה; אין שינוי ב־`SettingRow`.

כל 15 כתובות הייצור נשארו זהות לבסיס HTTP. הייצור הישן של find-letter כבר שונה מקוד הבסיס `90d91a3` (ללא מסך פתיחה ועם בורר grid בכותרת), ולכן ההשוואה למימוש הנוכחי נעשתה גם לבנייה נקייה של אותו בסיס; הפער הישן מתועד בנפרד ואינו מיוחס ל־S4. ערכי env אינם זמינים: הקלטות CDN, סרטון Drive אמיתי ו־Fully בטאבלט לא אומתו. אין טענת ניגודיות חדשה למשוב המקורי. בדיקות browser/e2e מקומיות לא הורצו ולא הותקן דפדפן.

## 2026-11-29 20:54 IST — כותרת מסך ההגדרות לפי המשחק הצורך

`GameSettingsPage` מציג בכותרת הראשית את `title` שכבר מועבר אליו, במקום המחרוזת הקבועה של הקיט. כך find-letter שומר את "הגדרות מורה" של המסך המקורי; passcode ממשיך להעביר "הגדרות" ולכן הכותרת שלו נשמרת. אין שינוי בשמירה, בנתוני הפרופילים, בגודל הפקדים או בחוזה ה־props.

בדיקת הכותרת הקיימת עודכנה לצפות לכותרת ה־fixture שהועברה בפועל. check של הקיט ושל passcode עברו, 23 בדיקות מסך ההגדרות עברו ו־Svelte MCP החזיר ללא אבחונים או הצעות. מאמת Cursor בדק את דלתת הקוד והמבחן והריץ check לקיט — PASS סטטי. אימות H1 ב־find-letter יושלם עם פריסת S4; אין טענת פריסה של תיקון זה לייצור. הממצא הנטען על חפיפת תוויות ארוכות בוטל לאחר שהמאמת תיקן מדידת containers במקום siblings; לא שונה `SettingRow`.

## 2026-11-29 19:38 IST — מימוש המוקאפ שנבחר למסכי passcode והגדרות הקיט (S3.4ה)

מומש `mockup/s3.4/v3/screen.html` שנבחר: מסך מורה בעמודה של `32rem`, סימון דריסה ופעולת חזרה לברירת המחדל בשורת הכותרת, תחום עריכה עדין ובחירת פרופיל למעלה עם ניהול בסוף. ב־passcode הוחזר סדר ההגדרות המקורי וההקראה וקריאת הספרות אוחדו בכרטיס. תצוגת המחזק המשובצת פוצלה ל־`EmbeddedBoosterFields` כדי שמבנה הטופס הוותיק יישאר זהה. נוסחי הממשק מרוכזים בקובצי השפה.

משוב ההצלחה והטעות משתמש בצבעים ובמידות של v3, במרכז החלון, עם הספירה בתוך כרטיס הטעות. מקום הרמז, הנקודות ולוח הספרות קבוע בכל מצב; הספרות נשארות `80×80` ובסדר LTR. מעטפת הניווט שקטה והפחתת תנועה מכובדת. אין שינוי ב־S1, במכונת המצבים, במיגרציות, בשמירת הפרופילים או בברירת המחדל של ההקראה. תיקון המקלדת היחיד מעבר לתצוגה הוא מעבר מיקוד יחד עם בחירת תחום בחצים/Home/End, ללא שמירה.

בדיקות היחידה של הקיט והמשחק עברו; בדיקות UI ממוקדות מכסות גם הסתרת דריסה בעריכת ברירת המחדל, שם פרופיל, איפוס, מיקוד והיעדר כתיבות מהתצוגה. אבחוני Svelte הקיימים ב־SettingsForm הושוו לבסיס. אימות הבנייה, הפריסה והרינדור נאסף בידי המתזמר כמפורט להלן; אין התחלה של S4. הראיות והמצב המדויק בתוצר `orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.4e.md` מחוץ לריפו.

המימוש עוקב אחר העיבוד המאושר של [unslop מאת Damir Sokolovsky, ‎@heydamir](https://github.com/heydamir/unslop/tree/620163eedb3529d9cd23a3994ed8d287d06f760d), ברישיון [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). שינויי המראה של v4/v5 לא אומצו.

### איסוף המתזמר — בנייה, פריסה ואימות חי

כל ששת המשחקים עברו `check` על המקור הסופי. עברו תשע בניות סדרתיות: ששת משחקי השורש, passcode עם `LG_BUILD=1`, הפורטל ודוגמת הקיט. טביעות המקור אומתו מול הבניות והפריסה. הפריסה בוצעה רק ל־`lg-passcode/main` ול־`learn-games/integration`; האתר החי הוא https://integration.learn-games.pages.dev/games/passcode/ . כל 15 כתובות הייצור הישנות החזירו 200 עם HTML זהה לבדיקה שלפני השינוי.

בדיקות הקיט המלאות עברו עם 570 pass, אחת skipped ותשע todo קיימות, וב־passcode עברו שש בדיקות. לאחר דלתת התצוגה עברו גם 27 בדיקות UI ממוקדות ובדיקות check של הקיט והמשחק; אבחוני Svelte הקיימים הושוו לבסיס. ביחידות המשחקים האחרים עברו find-letter (42), lotto server (130), wordys server (1) ו־proxy הפורטל (11). ב־train-addition שש assertions עברו אך Unhandled Rejection של שירות מחזק לא מאותחל גרם exit1; אותו כשל שוחזר בבסיס הנקי `2b6f9d7`. הבדיקה אינה מסומנת PASS ולא שונו מכונת המצבים או המבחנים שלה במסגרת S3.4ה; הטיפול מתועד לשלב S7.

ב־Chrome פרטי נפתחו ונצפו מסכי ההגדרות, המשחק והמשוב ב־1024×768 וב־1097×685. 150 בדיקות השוואה מדידה ל־v3 עברו, כולל עמודה 512px, כרטיס סיסמה 204px, רשימת פרופילים 136px, טיפוגרפיה, צבעים, מרכז משוב ומיקום קבוע ללוח. תוקנו שני פערי CSS שנמצאו ברינדור הראשון: select שהתארך בגלל קדימות flex, וכותרת נגישה מוסתרת שיצרה גלילה חיצונית. לא הוקטן הסולם כמו ב־v4/v5. חיצי המקלדת ו־Home/End מסנכרנים גם מיקוד בבחירת תחום, בלי כתיבה לאחסון.

תרחישי S3 ו־S3.1 עברו ב־36 בדיקות חיות: מיגרציית 9876, ברירת מחדל משותפת, דריסת פרופיל וביטולה, רענון ו־AdminGate, חזרה ובית תחת base, יצירה ומחיקה, כשל אחסון וניסיון חוזר. עריכת מחזק נשמרה לפני החלפת פרופיל בתוך 29ms. שתי עצירות מוקדמות היו בחיווט בדיקת המתזמר (מפה חסרה אחרי איפוס וציפייה שגויה ליעד כפתור הבית); החיווט תוקן והריצה הסופית עברה, בלי שינוי קוד מוצר עבורן.

ניגודיות המשוב נמדדה מליבות טקסט וסמלים ורקע בפיקסלי PNG: 14 דגימות בשני הגדלים, מינימום 10.5859:1. בדוגמה ב־slate על רקע צהוב וב־passcode כהה עברו 11 בדיקות חיות ו־16 דגימות ניגודיות: טקסט לפחות 6.5315:1, פקדים לפחות 3.4275:1. סימני שתי תיבות הסימון המשותפות משתמשים ב־CheckIcon וב־`--theme-text-on-brand`, כדי להישאר קריאים בערכות בהירות וכהות. לא שונתה התצוגה הידנית הוותיקה של SettingsForm.

הראיות נשמרות מחוץ לריפו ב־`orchestrator-tasks/learn-games-integration-20261125/`. בדיקות E2E/browser מקומיות לא הורצו ולא הותקן דפדפן; QA בוצע ב־Chrome קיים עם פרופיל זמני ופורט פרטי, ללא שימוש ב־9222. מדיה אמיתית מ־Drive/CDN ופעולות Fully אינן מאומתות בהיעדר env ומכשיר. מאמת עצמאי עבר בדיקת דפדפן נפרדת: 37 בדיקות רגרסיה, 22 בדיקות יציבות בכל מצבי הרמז/הקלדה/משוב, שמונה צילומי מוצר בשני הגדלים וחמש בדיקות דוגמה. צילומי המוצר נפתחו ונצפו גם אצלו. הקבלה החיה היא PASS; התאמת הקומיט נבדקת בנפרד לפני המיזוג. אין התחלה של S4 לפני שער 1.

---

## 2026-11-26 11:18

### הפרדת גדלי תלמיד ומורה בהנחיות העיצוב (S3.4א)

עודכן `docs/game-design-rules.md` §8 בנוסח שאבי אישר: הגדלים המוגדלים חלים על מסכי התלמיד, ואילו מסכי המורה משתמשים ב־WCAG 2.2 AA ובקני מידה רגילים של אפליקציות. כותרת טבלת הגדלים מסומנת כעת "מסכי תלמיד".

זהו שינוי תיעוד בלבד. לא שונו רכיבי המוצר, גופנים או גדלים בפועל, ולא בוצעה פריסה. המוקאפ השני נבנה מחוץ לריפו ומחייב אישור נפרד לפני מימוש; S4 אינו מאושר.

אימות: הנוסח בסעיף הושווה לבריף S3.4א, שורות הטבלה ויתר ההנחיות נשמרו ללא שינוי, ו־`git diff --check` עבר. בדיקת המונוריפו הורצה על קוד המוצר שלא השתנה, בסדרה כדי למנוע לחץ זיכרון; היא הסתיימה ב־exit 1 בגלל אבחוני בסיס בקובצי קוד ובמשתני סביבה חסרים. לא שונו רכיבי המוצר כדי לטפל בהם במסגרת שינוי התיעוד.

---

## 2026-11-25 21:44

### אייקוני SVG והדגשה כחולה נגישה ב־passcode (S3.3)

סמלי האימוג'י בכותרת, בשדה הקוד, במשוב וברמז הוחלפו באייקוני הקיט; הכותרת מציגה "הגדרות" בלבד. נוספו `EyeIcon`, `EyeOffIcon` ו־`LightbulbIcon`, ומשוב הצלחה/טעות משתמש ב־`CheckIcon`/`XIcon`. `VideoDialog` משנה רק את סמל השגיאה ל־SVG; הטקסטים ומנגנון הווידאו הוותיקים נשמרו. טקסטי המשוב והרמז של המשחק רוכזו בקובץ השפה. סריקה של כל מקור passcode וכל UI הקיט נקייה מאימוג'י בתפקיד סמל.

- ערכת passcode מגדירה הדגשה כחולה `#60a5fa`, מעבר עכבר `#3b82f6` וטקסט מעל ההדגשה `#0f172a`. טוקני הפאנל ושאר זהות הערכה נשמרו. פקדי המשחק, הפרופילים והמחזק המשובץ מקבלים את הצבע דרך החיווט הקיים. בניווט הדוגמה הופרד צבע הטקסט מצבע ההדגשה: `--theme-text-primary` על המשטח הבהיר, כדי למנוע כחול בהיר על לבן.
- בדיקות הקוד עברו: check בקיט, במשחק ובדוגמה, TypeScript של הקיט, 567 בדיקות קיט ושש בדיקות passcode. אחת skipped ותשע todo קיימות נשארו. המאמת העצמאי הריץ אותו סבב; לאחר צמצום שינוי הווידאו הורצו גם check/tsc של הדלתא. Svelte MCP נקי בתוספות; אבחוני VideoDialog זהים לבסיס לאחר נטרול מיקומים.
- בניות passcode לשורש ול־lg ובניית הדוגמה עברו. לאחר תיקון ניווט הדוגמה הורצו לה check ובנייה נוספים, בלי שינוי בקוד passcode שנפרס. חתימות 12 מקורות המשחק תואמות לבניות ולפריסה; חתימות כל 13 מקורות המוצר, כולל הדוגמה, תואמות לבניית הדוגמה הסופית. הפריסה בוצעה רק ל־lg-passcode, והקבלה דרך https://integration.learn-games.pages.dev/games/passcode/ . אין פריסה לפורטל הייצור.
- המתזמר עבר 47 בדיקות חיות במשחק, עשר במשוב וברמז ו־12 בדוגמה הסופית. המאמת עבר בנפרד 47 ועוד עשר. ששת תרחישי S3 עברו: מיגרציה, כללי ודריסת פרופיל, איפוס דריסה, רענון וניווט, ואי־שינוי האתר הישן. מעבר מיידי אחרי עריכת מחזק נמדד ב־63ms וב־31ms אצל המאמת, לפני debounce של שנייה. נבדקו גם חשיפת קוד בלחיצה ובמקלדת, הסתרה ברענון, כשל אחסון וניסיון חוזר, יצירה ומחיקה, ושמירת אנימציות ותזמון המשוב ללא שינוי במכונת המצבים.
- ניגודיות נמדדה מפיקסלי PNG: מילוי תיבת סימון מול הכרטיס 3.26:1 במשחק ו־4.07:1 במחזק, סימון פנימי מול המילוי 4.41:1. טקסט הפאנלים עבר לפחות 6.13:1 מול יעד 4.5:1, וטקסט ניווט הדוגמה 17.85:1. אלה מדידות של אזורי ההגדרות שנדרשו, ולא הצהרת נגישות גורפת לכל המשחק. צבעי המשוב הירוק/כתום הקיימים נשארו עם חוב ניגודיות טקסט, שתועד ל־REPORT של S9 עם הצעת תיקון ממוקדת.
- כל 15 כתובות הייצור נשארו עם HTTP200 ו־HTML זהה לבסיס. נשמרו שישה צילומי השוואה לפני/אחרי ללא שינוי קנה מידה, עם התאמת פיקסלים למקורות. QA לאחר שינוי מדיניות הדפדפן רץ ב־Chrome פרטי עם פרופיל זמני ופורט נפרד; דפדפן הפורטל לא שימש לקבלת המוצר.

סרטון Drive אמיתי, הקלטות CDN ופעולות בתוך Fully לא אומתו בהיעדר env ומכשיר, כפי שאושר. בדיקות browser/e2e מקומיות לא הורצו. תוצרי האימות נשמרו מחוץ לריפו בתיקיית המשימה. חזרה לשער 1 עם הצילומים החדשים נדרשת; S4 עדיין אינו מאושר.

---

## 2026-11-25 20:37

### מסך הגדרות במראה המשחק עם פאנלים כהים ובהירים (S3.2)

הפאנל הלבן הוחלף בכרטיסים חצי שקופים על רקע המשחק. `GameSettingsPage` מציג כותרת ישירות על הרקע ועמודה עד `36rem`; כל `SettingRow` הוא כרטיס עם כותרת `18px/700`, תיאור `14px` ופקד `16px`. בחירת הפרופיל ותחום עריכת המשחק נמצאות למעלה כשמופעלים; כרטיס ניהול הפרופילים נמצא בסוף.

- בקיט נוספו שתי פלטות לששת תפקידי הפאנל, וכל עשר הערכות ממפות את כל התפקידים. ערכת `passcode` החדשה משמרת את זהות `slate` ובוחרת פאנל כהה; `slate` והאחרות בהירות. גם שדות המחזק המשובץ, מספרים, URL, רשימות ו־placeholder משתמשים בטוקנים. המסך הוותיק והבחירה הידנית נשארו במסלולם; מנגנוני שמירה, scope, חיווי Result ומיגרציה לא השתנו.
- המבצע והמאמת הריצו כל אחד את check הקיט, TypeScript, check של passcode והדוגמה, 566 בדיקות קיט ושש בדיקות passcode. כולן עברו, עם אזהרות ו־skip/todo קיימים. טסט חדש מחייב כל ערכה להגדיר את ששת תפקידי הצבע ומשווה את זהות passcode ל־slate; רגרסיית מבנה מוודאת שניהול הפרופילים בסוף.
- שלוש בניות עברו: passcode לשורש ול־lg, ודוגמת הקיט. 26 קובצי מוצר אומתו בטביעות לפני הבנייה, אחריה ומול המסירה. הפריסה הייתה ל־lg-passcode בלבד, והבדיקה דרך כתובת האינטגרציה. שש דרישות S3 נשמרו: מיגרציית 9876, כללי משותף, דריסה וביטולה, רענון, ניווט ונכסים. root עבר 37 בדיקות במשחק, עשר בדוגמה ושלוש בדיקות סגנון הכוללות תשעה שדות פנימיים; מעבר הפרופיל התבצע 91ms אחרי עריכת המחזק, לפני debounce. כשל אחסון וניסיון חוזר עברו.
- נוצרה השוואה של צילום המקור משמאל מול החדש מימין, בלי שינוי קנה מידה; אומתה התאמת כל פיקסל לשני המקורות. הצילומים נשמרו מחוץ לריפו. ניגודיות נמדדה מפיקסלי PNG מרונדרים אחרי שילוב השקיפות עם הרקע: ראש ותחתית גרדיאנט passcode ו־slate על צהוב, טקסט ראשי ומשני; כל המדידות מעל 4.5:1, המינימום 6.13:1. כל 15 כתובות הייצור החזירו 200 ו־HTML זהה לבסיס.
- מאמת עצמאי העניק PASS סופי אחרי סקירה, בדיקות קוד, 50 בדיקות חיות, שני צילומים ממוקדים, חישוב ניגודיות חוזר מפיקסלי PNG ואימות 15 כתובות הייצור. מעבר הפרופיל אצלו נמדד 60ms לפני debounce; אין 404 או pageerrors. התאמת הקוד לקומיט נבדקת לפני המיזוג. סרטון Drive אמיתי, הקלטות CDN ו־Fully נשארו ללא אימות בהיעדר env ומכשיר. בדיקות browser/e2e מקומיות לא הורצו לפי הבריף. S4 דורש אישור בשער 1 המחודש עם ההשוואה בראש המסירה.

---

## 2026-11-25 19:29

### פאנל הגדרות אחיד ושמירת מחזק לפני החלפת פרופיל (S3.1)

מסך ההגדרות המשותף בקיט מציג כרטיסים לבנים ברוחב מרבי 42rem בתוך מעטפת גלילה שקופה. `SettingRow` מאחד את שמונת שדות passcode לעמודה אחת, עם סימון דריסה ואיפוס בתוך השורה. תחום עריכת המשחק נמצא בכרטיס הפרופיל, וכותרת המחזק מציינת את הפרופיל שאליו הוא שייך.

- בחירה ברשימת הפרופילים מפעילה את הפרופיל אחרי השלמת שמירת המחזק, כולל עריכה נוספת בזמן שמירה. כשל אחסון משאיר את הפרופיל והטיוטה לעריכה ולניסיון חוזר. יצירה ומחיקה משתמשות באותו מחסום שמירה. המסך הידני הישן, לרבות "שמור וסגור", נשאר בהתנהגותו הקודמת.
- חיווי "נשמר" מופיע לכשתי שניות אחרי הצלחה. צרכני המשחק מוסרים את ה־Result האמיתי לעזר `useGameSettingsSaveStatus` דרך context; אין ניסיון כתיבה נוסף מתוך מאזין. הדוגמה משתמשת ברכיב שדות ילד כדי לקבל את ההקשר של המסך.
- check בקיט, ב־passcode ובדוגמה, tsc של הקיט, 553 בדיקות קיט ושש בדיקות passcode עברו. מאמת נפרד הריץ את הבדיקות ואת דלתת בדיקות המסך. שלוש הבניות עברו: passcode לשורש ול־lg, ודוגמת הקיט. בדיקת Svelte הנוספת נשארה עם שגיאת private Props קיימת ב־SegmentedControl בלבד; בבסיס היו שלוש שגיאות. הבדיקה הרגילה עוברת והאזהרות הקיימות הושוו לבסיס.
- passcode נפרס ל־lg-passcode ונבדק דרך כתובת האינטגרציה. root עבר 35 בדיקות במשחק ושש בדוגמה; המאמת עבר 41 בדיקות חיות. נבדקו מיגרציית 9876, כללי משותף, דריסת פרופיל וביטולה, רענון וניווט, וכן מעבר מיידי לפני debounce, כשל אחסון וניסיון חוזר. הפאנל נבדק על רקע כהה ועל רקע sort-cards צהוב עם slate. תצלומי 1024×768 נשמרו מחוץ לריפו.
- כל 15 כתובות הייצור שנשמרו בבסיס החזירו 200 ו־HTML זהה. המנהרה ושרת הדוגמה הזמניים נסגרו לאחר האימות. סרטון Drive אמיתי, הקלטות CDN ו־Fully לא אומתו בהיעדר env ומכשיר; בדיקות browser/e2e מקומיות לא הורצו לפי הבריף.
- S3.1 חוזר לשער 1 עם התצלומים החדשים. S4 מחייב אישור נפרד; פורטל הייצור אינו חלק מהשלב.

---

## 2026-11-25 18:15

### תרגול סיסמה במסך ההגדרות המשותף

passcode הועבר ל־`defineGameSettings` ול־`GameSettingsPage`, עם מיגרציה מהמפתח הפרטי להגדרות כלליות ודריסות פרופיל. שמונת שדות המשחק עטופים ב־`OverriddenMark`; כל אירוע עריכה כותב patch בתחום הנבחר. הוסר ממשק המחזק העצמאי, והטקסטים רוכזו בשירות השפה.

- סכמת ArkType היא מקור הטיפוס, והמיגרציה הקיימת משלימה רק שדות חסרים תוך שמירת false ו־0. אין עוד אפקט או אחסון פרטי של הגדרות המשחק. נוסף helper אתחול משותף למעטפת, למשחק ולהגדרות; טופס המחזק נוצר אחרי ההשלמה גם כשהתגמול במשחק כבוי.
- `bun run check` ושש בדיקות Bun/Node עברו, גם בעץ מאמת נפרד. שלוש הבניות עברו: passcode לשורש ול־lg והפורטל. המימוש החדש נקי מאבחוני Svelte; הצעות קיימות במסך המשחק הושוו לבסיס.
- המשחק נפרס רק ל־`lg-passcode` והפורטל רק לענף `integration`. באימות חי קוד 9876 עבר מהמפתח הישן, שינוי כללי חל בשני פרופילים, דריסת PIN בפרופיל ב' לא שינתה את א', וביטולה החזיר לכללי. רענון, AdminGate, בית וחזרה ונכסים עברו ללא שגיאות. נבדקו גם מחזק נפרד, מצב כבוי וגלילה במעטפת המשחק.
- כל 15 כתובות הבסיס הקיימות החזירו 200 עם HTML זהה לבסיס S0. צילומי 1024×768 וראיות נמצאים בתיקיית המשימה מחוץ לריפו. סרטון אמיתי/הקלטות/CDN/Fully לא נבדקו בהיעדר env ומכשיר; בדיקות browser/e2e מקומיות לא הורצו.
- זהו שלב S3 בענף האינטגרציה. המשך לשאר המשחקים מחייב את שער 1; פריסת פורטל הייצור אינה חלק מהשלב.

---

## 2026-11-25 17:53

### מסך הגדרות משותף למשחקים ופרופילים

נוסף `GameSettingsPage` בקיט: כותרת וחזרה, ניהול פרופילים, תחום עריכה כללי או פרופיל, שדות המשחק וטופס מחזק משובץ. `ProfileBar` חולץ מהטופס הישן; `OverriddenMark` מסמן דריסות ומאפשר לבטל שדה או את כולן. המחרוזות החדשות מרוכזות בקיט ובדוגמה.

- הדוגמה החדשה ב־`apps/kit-test-screen/src/routes/showcase/settings/` מציגה עריכה כללית מול ערכים אפקטיביים. היא וה־layout ממתינים להבטחת אתחול משותפת לפני יצירת טופס המחזק. טעינה קרה מעדיפה את המחזק השמור בפרופיל, ושמירה ממתינה מתבטלת בהחלפתו.
- נוסף `arktype` כתלות ישירה בדוגמה. `Settings` הישן ממשיך להציג פרופילים כברירת מחדל; רק המסך החדש מסתיר את הפס הפנימי הכפול.
- אימות עצמאי: 538 בדיקות יחידה עברו, אחת דולגה ותשע `todo` קיימות; check בקיט ובדוגמה והידור appTS עברו. בניית הדוגמה עברה. אבחוני Svelte ברכיבים החדשים נקיים, ואבחוני הטופס הישן נבדקו מול הבסיס.
- באימות חי דרך מנהרה זמנית נבדקו שלושת מצבי הפרופילים, שיתוף כללי, דריסות, ביטול שדה וכולן, רענון ושמירת מחזק נפרד. נבדקו גם קריאות וגלילה ב־slate במסגרת מוגבלת, ללא שגיאות דף ובקשות HTTP נכשלות בסבב הסופי. הצילומים בגודל 1024×768 והלוגים נשמרו בתיקיית המשימה מחוץ לריפו.
- אין env, ולכן סרטון מחזק אמיתי ורשימת אפליקציות לא אומתו; בדיקות browser/e2e מקומיות לא הורצו לפי מגבלת הסביבה. המנהרה מיועדת לבדיקה זמנית בלבד ותיסגר באיסוף השלב.

---

## 2026-11-25 17:22

### שמירת חוזה Result גם כשקלט ההגדרות אינו ניתן לשכפול

`GameSettingsHandle.set` שכפל את המיזוג לפני כניסה לאימות, ולכן `Proxy` בקלט גרם ל־`DataCloneError` במקום `err`. המיזוג מועבר כעת לאימות, והשכפול נשאר בתוך הטיפול בשגיאה. לא שונו חתימות או ערכי הגדרות.

נוספה בדיקה לכל אחד מהתחומים `general` ו־`profile`: הפעולה מחזירה `err`, והזיכרון וה־localStorage נשארים כפי שהיו לפני הכתיבה. 527 בדיקות היחידה עברו; `bun run check` והידור `tsconfig.app.json` עברו. רכיבי UI ממשיכים להעביר ערכים פשוטים או snapshot כשנדרש.

---

## 2026-11-25 17:08

### קיט: הגדרות כלליות ודריסות פרופיל

שלב S1 מוסיף state v3 עם `generalGameSettings` והגדרות פרופיל חלקיות. `defineGameSettings` מספק טעינה סינכרונית לפני אתחול המחזק, כתיבה לכללי או לפרופיל, ביטול דריסות והרשמה לשינויים. ההגדרות בפועל הן מיזוג שטוח של ברירות מחדל, כללי ודריסות.

- נוספו מיגרציית v2→v3, העברת מפתחות משחק פרטיים ומפתח מראה המחזק, גיבוי תוכן לא תקין ושמירת המקור כשכתיבה נכשלת. ה־API הישן נשאר בעטיפות כלליות עם סימון `@deprecated`.
- ייצוא וייבוא כוללים הגדרות כלליות; ייבוא v2 עובר את אותה מיגרציה. מיגרציות משחק אינן מרחיבות דריסות חלקיות בברירות מחדל חדשות.
- אימות: 525 בדיקות יחידה עברו; בדיקה אחת דולגה ותשע `todo` קיימות. `bun run check`, הידור `tsconfig.app.json` והידור בדיקות החוזה עברו. פירוט בקיט ובתוצר S1 מחוץ לריפו.
- אין שינוי במשחקים או ברכיבי UI בשלב זה. מאמת Cursor עצמאי קיבל PASS והריץ את היחידה, check והידור appTS. לאחר שילוב S0 ו־S1 עברו שוב בדיקות הקיט, check של הקיט/הפורטל/תרגול הסיסמה והידור appTS; קונפליקטי יומנים נפתרו תוך שמירת שתי הרשומות.

---

## 2026-11-25 16:59

### הכנת ענף האינטגרציה לששת המשחקים

נוספו יעדי התיווך של ששת המשחקים תחת `/games/<slug>/`, נתיב טיימר משותף בפורטל ומסלול בנייה אחיד `LG_BUILD` לתרגול סיסמה. פריסת הפורטל הייעודית מכוונת לענף `integration` בלבד; יעדי הייצור והקישורים לגרסאות הפיתוח נשארו בתצורה הקיימת.

#### מה בוצע?

- `apps/main`: טבלת שישה יעדי `lg-*`, תלות בקיט, `/overlay-timer` ללא SSR, וקובץ הדגמת רשימת האפליקציות. בדיקות התיווך עודכנו לרשימה המורחבת ולדחיית slug שאינו מורשה.
- תרגול סיסמה: `build:lg` ו־`deploy:lg`, `wrangler.lg.jsonc`, פלט נפרד `.svelte-kit/cloudflare-lg`; הוסר מנגנון הפיילוט. בניית השורש ממשיכה להשתמש בתצורתה המקורית.
- הקיט בודק Fully בתוך `OverlayTimerPage` ואינו מציג את הטיימר מחוצה לו; נתיבי הפורטל והמיון מפנים לשורש באמצעות `goto` עם `replaceState`. callback אופציונלי שומר את הקיט עצמאי מ־SvelteKit. הגדרת טיימר האוברליי מוסתרת מחוץ ל־Fully.
- נשמרו צילומי בסיס לששת מסכי ההגדרות בגודל 1024×768. הראיות והבריף הפרטי נמצאים בתיקיית המשימה מחוץ לריפו.

#### בדיקות ומגבלות

- בדיקות `check` של הפורטל, תרגול הסיסמה, המיון והקיט עברו, וכן בדיקות יחידת ה־proxy.
- בדיקת Svelte MCP הרשמית לרכיב הטיימר ולנתיבים החדשים נקייה; אבחוני `SettingsForm` זהים לאלה של הבסיס.
- בהיעדר קובצי env לא ניתן לאמת הקלטות CDN, סרטון מחזק מדרייב ורשימת אפליקציות Fully. בדיקה בתוך Web Overlay של Fully ממתינה לטאבלט. בדיקות browser/e2e מקומיות לא הורצו בהתאם לבריף.
- שלוש הבניות עברו: הפורטל, תרגול סיסמה לשורש ול־lg. הפורטל נפרס רק ל־integration ומשחק ה־lg לפרויקט הייעודי.
- באימות חי הפורטל והמשחק החזירו 200; `/overlay-timer` הפנה לשורש ללא רינדור טיימר, שגיאות דף או בקשות נכשלות. סקירה עצמאית של הקוד ובדיקות ה־proxy קיבלה PASS; האימות העצמאי החי משלים את שער המיזוג.

---

מסמך זה מתעד שינויים **חוצי פרויקטים** ותשתית כללית במונוריפו.

לתיעוד ספציפי של כל פרויקט, ראה את קובץ `docs/walkthrough.md` בתוך תיקיית הפרויקט.

---

## 2026-11-25 14:58

### פריסת הפיילוט ואימות הזרימה תחת הדומיין המשותף

הפיילוט נפרס ל-[פורטל התצוגה המקדימה](https://games-pilot.learn-games.pages.dev/)
ול-[משחק תרגול הסיסמה](https://games-pilot.learn-games.pages.dev/games/passcode/).
שרת המשחק החדש הוא [lg-passcode](https://lg-passcode.pages.dev/games/passcode/).
פריסת הפורטל נשארה בענף `games-pilot`; הייצור עדיין בגרסתו הקודמת.

#### מה בוצע?

- המשחק נפרס ל-lg-passcode בענף main, והפורטל ל-preview בלבד. נבדקו HTTP 200,
  הגדרות ישירות ו-`__data.json`. בקשה ללא לוכסן מופנית לאותו מקור עם אותה שאילתה.
- בדפדפן בגודל 1024×768 נבדקו פתיחת המשחק מקישור הפורטל, לחיצת ספרה, בית,
  פתיחת הגדרות בקצב AdminGate, שינוי הקוד ורענון, חזרה והזנת קוד נכון שמגדילה מונה.
  לא נצפו שגיאות דף או בקשות שנכשלו בזרימה הזאת; צילומים נשמרו עם ראיות המשימה.
- מאמת עצמאי ב-Cursor בדק את הזרימה, שמירת ההגדרות, הנכסים והשירותים הקיימים
  בטאבים נפרדים וחזר עם PASS. לא נדרשו שינויי קוד בעקבות האימות החי.
- `learn-booster-profiles:v1` נוצר ב-localStorage של מקור ה-preview. הגדרות
  המשחק נשמרות עדיין ב-`passcode-practice-settings`, ולא ב-`gameSettings` של הפרופיל.
  שינוי קוד לתרגול שרד רענון; ערך הבדיקה הוחזר למקורו.
- רק הקישור לתרגול סיסמה השתנה. כל יתר קישורי הפורטל נמצאו זהים ועונים 200.
  המשחק הישן והפורטל בייצור עונים 200 וה-HTML שלהם זהה לטביעות שנמדדו לפני השינוי.

#### מעקפים ופתרונות

- `wrangler pages deploy` מסרב לדגל `--config`, אף שהוא מופיע כדגל גלובלי
  ב-Wrangler. הניסיון הראשון נעצר לפני העלאה. הוסר הדגל מ-`deploy:pilot`:
  הבנייה עדיין משתמשת ב-`wrangler.pilot.jsonc`, והפריסה משתמשת בתיקיית הפיילוט,
  ב-`--project-name lg-passcode` ובחשבון המפורשים לצד קובץ Wrangler הסטנדרטי.
  פקודה זו נבדקה בפריסה מוצלחת; קובץ התצורה הישן אינו משתנה.

#### מצב ושאלות פתוחות

- אין פריסת פורטל לייצור, שינוי DNS או מיזוג. אלה מחכים לאישור נפרד לפי הבריף.
- מיגרציית הגדרות תרגול הסיסמה לפרופיל משותף לא בוצעה ודורשת החלטה נפרדת.
- בקיט כדאי לאפשר כתובת/base ל-Fully Kiosk overlay ולנתיבי הדגמה לפני הרחבה
  למשחקים נוספים; הסריקה מצאה חיבור כתובות ל-origin גם בקוד, מעבר להערות.

---

## 2026-11-25 14:49

### פיילוט תרגול סיסמה תחת `/games/passcode/` בפורטל

נוסף מסלול בנייה נפרד לתרגול סיסמה תחת הדומיין המשותף. בדיקות הקוד והבניות
עברו; התוצר מוכן לפריסה ל-lg-passcode ולתצוגה המקדימה של הפורטל.

#### מה בוצע?

- **הפורטל (`apps/main`)** — קישור תרגול סיסמה ב-`AVAILABLE_GAMES` הוא
  `/games/passcode/`. ‏`hooks.server.ts` מתווך בקשות דרך `lib/server/game-proxy.ts`,
  עם טבלת יעדים שבה רשום רק `passcode → https://lg-passcode.pages.dev`.
  נתיבים אחרים ממשיכים ל-`resolve` הרגיל. עמוד השורש מצהיר `prerender = false`;
  לא נוסף עמוד catch-all שמציג את הפורטל בנתיבי המשחקים.
- **התיווך** — נשמרים הנתיב, השאילתה המקורית, השיטה, הגוף, הסטטוס, כותרות התשובה
  וה-stream שלה. קריאת `request.url` שומרת גם `__data.json` ופרמטרים ש-SvelteKit
  עשוי להסיר מ-`event.url`. הפניות נשלפות עם `redirect: 'manual'` ו-`Location`
  של שרת המשחק מתורגם למקור הציבורי. ‏`Origin` של בקשה מאותו מקור מתורגם לשרת
  המשחק לצורך בדיקת CSRF שלו; מקור חיצוני נשמר.
- **המשחק (`apps/passcode-practice`)** — `PASSCODE_PILOT=1` קובע
  `kit.paths.base = '/games/passcode'`; ‏`paths.relative = false` נותן כתובות נכסים
  מפורשות תחת ה-base. בית, AdminGate להגדרות וחזרה מההגדרות משתמשים ב-`$app/paths`.
  כתובת הבית מסתיימת בלוכסן. נוסף `static/favicon.svg` במקום הפניה ל-PNG שאינו קיים.
- **בנייה ופריסה** — `bun run build` ו-`deploy` הישנים נשארו לבנייה לשורש ולפרויקט
  `passcode-practice`. ‏`build:pilot` בונה בעזרת `wrangler.pilot.jsonc` לתיקייה
  `.svelte-kit/cloudflare-pilot`; ‏`deploy:pilot` מכוון במפורש ל-`lg-passcode`, ענף
  `main`, בחשבון Avibr. בפורטל נוסף `deploy:pilot` ל-preview בשם `games-pilot`
  באותו חשבון. פריסת הפורטל לייצור וכל מיזוג נשארו בשער אישור נפרד.

#### ממצא שמירה — ממתין להחלטת אבי

`apps/passcode-practice/src/lib/stores/settings.svelte.ts` ממשיך לשמור את הגדרות
המשחק במפתח הפרטי `passcode-practice-settings`. אין בו שימוש ב-`gameSettings`
של הפרופיל. הקיט מאתחל את `learn-booster-profiles:v1` דרך `boosterService.init`,
אך זה אינו הופך את הגדרות המשחק להגדרות פרופיל. מנגנון השמירה לא השתנה;
העברתו לפרופיל דורשת משימה נפרדת.

#### בדיקות ומגבלות

- `cd apps/main` ואז `bun run test:proxy` — בדיקות ללא תלות בהתקנה, עם `node:test`:
  רשימה מותרת, `__data.json`, ‏`_app`, גוף בינארי, כותרות, הפניות, ‏`HEAD`, ‏`304`, ‏`404`.
- `bun run check` עבר בשני היישומים וגם עם `PASSCODE_PILOT=1`; אין שגיאות.
  עשר אזהרות בקיט קיימות גם בבדיקת הבסיס ונשארו כפי שהיו.
- build עבר ל-main ול-passcode בשורש ובפיילוט. אומת מבנה הנכסים תחת
  `games/passcode/`; קובץ `_routes.json` של הפורטל אינו מחריג את נתיבי המשחקים.
- סקירת קוד עצמאית ב-Cursor אישרה את השינוי והריצה את בדיקות התיווך בהצלחה.
  בדיקה חיה תתבצע על preview; כלי Svelte MCP לא היו זמינים בסשן.
- בקיט נותרו כתובות שורש ייעודיות ל-Fully Kiosk (`/overlay-timer`) ולרשימת יישומי
  הדגמה (`/example-app-list.json`). בתרגול סיסמה אין route או נכס כזה גם בבנייה הישנה;
  התאמתם למשחקים נוספים תדרוש API בקיט שמקבל base או כתובת מהמשחק.

---

## 2026-11-25 11:56

### כפתור ההגדרות אחיד בכל המשחקים — `IconButton variant="floating"`

אבי ראה בתצוגה המקדימה שכפתור ההגדרות נראה אחרת בכל משחק: אפור על עיגול בהיר ב"איפה האות?", סגול עם צל בלוטו, ולבן על עיגול כהה במשחקים עם הפס העליון הכהה. הגלגל עצמו כבר היה אותו `SettingsIcon`. ההבדל הגיע מה-theme של כל משחק ומעיצוב פרטי בלוטו וב-Wordy's. גם ב-`dev` הכפתור לא היה אחיד: ארבעה מימושים שונים.

#### מה בוצע?

- **קיט** — ל-`IconButton` נוסף `variant="floating"`: עיגול לבן חצי-שקוף, blur, צל, אייקון `slate-600`. המראה קבוע ולא תלוי ב-theme, ונלקח מהכפתור הצף של Wordy's (`wd-float-btn`).
- **משחקים** — כפתור ההגדרות ב-find-letter (מסך פתיחה ומסך משחק), בלוטו, בתרגול סיסמה, במיון כרטיסים, ברכבת החיבור וב-Wordy's עבר ל-`floating`, עם אייקון בגודל 22. כפתור ה"בית" שליד ההגדרות בפס העליון של תרגול סיסמה, מיון כרטיסים ורכבת החיבור עבר גם הוא, כדי ששני הכפתורים בפס ייראו אותו דבר.
- **נמחקו** העיצובים הפרטיים `lotto-settings-button` (לוטו) ו-`wd-float-btn` (Wordy's).
- **בדיקה** — `apps/kit-test-screen/src/lib/primitives/IconButton.svelte.test.ts`: מקרה ל-`floating`.

#### בדיקות

- `bun run check` — 0 שגיאות בקיט, בשישת המשחקים וב-`kit-test-screen`.
- build של ששת המשחקים עבר; צילום הפינה העליונה במשחקים — הכפתור זהה בכולם.
- בדיקת ה-browser החדשה **לא רצה**: הדפדפן של Playwright (`chromium_headless_shell-1208`) לא מותקן במכונה.

---

## 2026-11-20 15:10

### קיט: theme "lotto" — הלוטו על קומפוננטות ה-shell

- `packages/learn-booster-kit/src/ui/theme/themes/lotto.css` — theme חדש שממופה מצבעי הלוטו (אינדיגו/סגול, ירוק ל"המשך", גופן המערכת). radius נשאר 4/8/16px — מה שהמשחק קיבל לפניו — כדי שאף `rounded-*` במשחק לא ישתנה.
- `styles.css` מייבא אותו; `apps/kit-test-screen` — אפשרות "Lotto" בבורר.
- הלוטו (`app.html`: `data-theme="lotto"`) עובר ל-`GameShell` / `HeaderBar` / `ScoreBadge` / `IconButton` / `Button` — פירוט ב-`apps/lotto-game/docs/walkthrough.md`.

---

## 2026-11-20 14:35

### שלבים 3-4 בתכנית הפלטפורמה — Provider משותף "אותיות וניקוד", find-letter והלוטו עליו

"תוכן אחד, כמה משחקים": המאגר של find-letter (אותיות, ניקוד, צירופים, דמיון, מיפוי TTS) יצא מהמשחק ל-Provider משותף בקיט, ושני משחקים צורכים אותו.

#### מה בוצע?

- **קיט** — `src/content/providers/hebrew-letters/` (subpath `learn-booster-kit/content/hebrew-letters`): `hebrewLettersProvider`, צירים `letters` (26, מינימום 2) × `vowels` (10, מינימום 1), deck קרטזי מסונן ב-`isValidCombination`, `getSpeakText`, `areItemsSimilar`, `LetterPairContent`. `AxisSelector` קיבל `enforceMinSelected` / `defaultSelection` (additive). אייקון ייחודי לבורר סוג התוכן.
- **find-letter** — המשחק גנרי מעל ה-Provider; הגדרות v6 (`contentProviderId` + `contentSelections`) רשומות ב-`registerGameSchema` עם מיגרציה (סוגר את §9.1).
- **לוטו** — `hebrew-letters` נרשם כ-Provider רביעי לצד `letters`/`shapes`/`reading`; אין שינוי בצורת ההגדרות השמורות.
- **תיעוד** — `docs/platform-plan.md` §6.4: איפה ה-Provider המשותף יושב ולמה; `packages/learn-booster-kit/docs/content-provider.md` §7.

#### החלטות ארכיטקטורה

- **התוכן המשותף בקיט ולא ב-package נפרד** — בלי תלות חדשה ובלי שינוי lockfile; subpath נפרד שומר את ה-root export נקי. מעבר ל-`packages/content-*` כשיהיו כמה חבילות תוכן.

## 2026-11-19 11:04

### קיט: `wordys` — tokens תצוגה לכותרת מסך הפתיחה

`wordys.css` מגדיר את ה-tokens האופציונליים של `StartScreen`: ‏`--theme-text-heading` כתום
(`#ea580c`, ה-brand-primary), ‏`--theme-font-size-display` ‏`clamp(3.75rem, 10vw, 6rem)` ומשקל 900 —
כמו `text-6xl md:text-8xl font-black text-orange-600` במסך הפתיחה של wordys-game. היום רק
ה-showcase של `kit-test-screen` משתמש ב-`wordys`.

#### בעיה פתוחה שנמדדה — `rounded-sm/md/lg` של Tailwind ממופים ל-radius של ה-theme

`tokens.css` ממפה `--radius-sm/md/lg` ל-`--theme-radius-*`, ולכן כל `rounded-lg` בקוד של
אפליקציה משתנה עם ה-theme. ב-wordys (שייבא את הסגנונות של הקיט בלי `data-theme`)
הערכים היו 4/8/16px של `default`; עם `data-theme="wordys"` הם 12/20/32px והמקשים במקלדת
התעגלו. wordys נועץ את הערכים הקודמים ב-`layout.css` שלו. ב-sort-cards / train-addition /
passcode ה-build השני של Tailwind (דרך `SiteBoosterMain` → `ui/app.css`) דורס בפועל את
`--radius-lg` ל-`.5rem` — כך שגם `Card` של הקיט יוצא שם 8px. שתי הבעיות מפורטות בדוח P5.

---

## 2026-11-19 10:51

### קיט: `slate` — גודל כותרת התצוגה לפי רוחב המסך

`--theme-font-size-display` של `slate` שונה מ-`clamp(3rem, 7vmin, 3.75rem)` ל-`clamp(3rem, 6vw, 3.75rem)`.
במשחקים הכותרת היא `text-5xl md:text-6xl` — תלויה ברוחב, ולכן 60px גם במסך נמוך כמו
1097×685 (עם `vmin` יצא 48px). נמדד בצילומי sort-cards ו-train-addition.

---

## 2026-11-19 10:46

### קיט: תיקונים — header כהה של `slate`, גדלי `CooldownRing`, טיפוס ב-`tts`

- **`slate.css` — ה-header הכהה לא עבד.** הבלוק `[data-theme='slate'] header.lbk-header-bar`
  דרס רק `--theme-*`, אבל ה-utilities (`bg-surface-sunken`, `text-text-secondary`…) קוראים
  `--color-*`, ש-Tailwind מגדיר ב-`:root` כ-`var(--theme-*)` — והערך נפתר פעם אחת ב-`:root`.
  נמדד ב-sort-cards: כפתור ב-header קיבל `rgb(254, 243, 199)` (ה-sunken הבהיר) במקום
  `rgba(255,255,255,0.12)`. התיקון דורס באותו בלוק גם את ה-aliases `--color-*`.
- **`CooldownRing` — ברירות המחדל של הגודל עברו ל-CSS של הקומפוננטה ב-`@layer components`.**
  `SiteBoosterMain` / `SettingsMain` של הקיט מייבאים את `ui/app.css`, שמריץ build שני של
  Tailwind (סורק רק את האפליקציה). ה-chunk הזה נטען אחרי ה-CSS של האפליקציה ומגדיר
  שוב `.text-xl` באותו layer, כך ש-`sm:text-3xl` של הטבעת "נדרס" (נמדד: 20px במקום 30px
  ב-1024px). ‏`ringClass` / `numberClass` / `messageClass` ריקים כברירת מחדל ו-utilities
  של הצרכן עדיין גוברות. (ה-build הכפול עצמו נשאר — ראה בעיות פתוחות בדוח P5.)
- **`tts.ts`** — cast מפורש של `SpeechSynthesisUtterance` ל-`UtteranceLike`; ה-tsconfig
  הקפדני של האפליקציות דחה את ההשמה (`onend` עם פרמטר צר יותר).

---

## 2026-11-19 10:43

### קיט: `StartScreen` — `layout="fill"`, תוכן בין הכותרת לכפתור, ו-tokens תצוגה ל-`slate`

מסך הפתיחה של sort-cards יושב מתחת ל-header ויש בו בורר נושא ברוחב `max-w-lg`
בין הכותרת לכפתור. כדי להעביר אותו ל-`StartScreen` נוספו props תוספתיים:

- **`layout: 'screen' | 'fill'`** (ברירת מחדל `screen` — `min-h-screen` כמו קודם).
  ‏`fill` ממלא את ההורה (`h-full`), גולל בתוכו ומרכז ב-`justify-center-safe`, כך שתוכן
  גבוה מהמסך מתחיל מלמעלה ולא נחתך משני הצדדים.
- **`children`** — snippet בין הכותרת לכפתור, מחוץ לעמודת הכפתור (`max-w-xs`).
- **`class`** — classes נוספים לעטיפה (ריווח, אנימציית כניסה).
- **`slate.css`** — הוגדרו ה-tokens האופציונליים של הכותרת (`--theme-text-heading`
  slate-800, ‏`--theme-font-size-display` ‏`clamp(3rem, 7vmin, 3.75rem)`, משקל 900),
  כמו `text-5xl md:text-6xl font-black` במשחקים. היום רק ה-showcase של
  `kit-test-screen` משתמש ב-`slate`.
- טסטים: 3 טסטים נוספים ב-`test/ui/shell/shell-ssr.spec.ts`.

---

## 2026-11-19 10:40

### קיט: `CooldownRing` ו-`HomeIcon`

- **`CooldownRing`** (`src/ui/primitives/`) — טבעת ספירה לאחור **inline**, בתוך זרימת הדף.
  ב-sort-cards וב-train-addition הטבעת יושבת מתחת לכרטיס / לכפתורי התשובה והתוכן
  נשאר גלוי, כך ש-`CooldownOverlay` (שחוסם את המסך) לא מתאים. ‏props: `untilTs`,
  `durationMs`, `message`, `reserveSpace` (ברירת מחדל `true` — שקופה אבל תופסת מקום,
  כמו במשחקים), `onComplete`, ו-`ringClass` / `numberClass` / `messageClass` עם ברירות
  מחדל שמשחזרות את הגדלים של המשחקים. צבעים מה-theme: `feedback-error` לקשת ולמספר,
  `border-subtle` למסלול.
- **`HomeIcon`** — אייקון בית (Feather), אותו API כמו שאר האייקונים. מחליף את
  `home.svg` המקומי בכפתורי הבית של ה-header.
- טסטים: `test/ui/primitives/cooldown-ring-ssr.spec.ts` (7, node).

---

## 2026-11-19 10:33

### קיט: כלי אודיו משותפים — `sound`, `tts`, הקלטות קוליות, ו-`shuffleArray` ב-index

שלב 5 בתוכנית הפלטפורמה (`docs/platform-plan.md` §9.2) מחלץ את הכפילויות של
`sound.ts` ו-`tts.ts` מהמשחקים לקיט. המודול החדש `src/lib/audio/` מיוצא מ-`index.ts`
בבלוק אחד (יחד עם `shuffleArray`, `CooldownRing`, `HomeIcon`).

#### מה בוצע?

- **`sound.ts`** — `createUiSounds({ success, error, win })` מחזיר `playSuccess` /
  `playError` / `playWin` (no-op כשלא הוגדר). כל צליל הוא `{ src, volume }`; ‏`src`
  יכול להיות פונקציה שנפתרת בזמן ההשמעה (למשל lookup ב-manifest של wordys).
  גם `createSoundPlayer` לשמות חופשיים ו-`playAudio(url)` שמתממש בסוף ההשמעה.
  הנתיבים נשארים אצל כל משחק — הקיט לא קובע איפה הקבצים יושבים.
- **`tts.ts`** — `speakText(text, options)`: ‏Fully Kiosk → Web Speech (`he-IL`, 0.9,
  `cancel()` לפני הקראה) → שקט. ב-Fully ה-Promise מתממש אחרי 800ms (Fully לא מדווח
  סיום). `useFully: false` למשחק שהקריא רק ב-Web Speech (wordys).
- **`voice-assets.ts`** — `createVoiceAssetPlayer({ assets, baseUrl })`: הקלטות MP3
  שנטענות ומפוענחות פעם אחת לזיכרון (Web Audio), עם fallback ל-TTS מהטקסט של הנכס
  כשהקובץ עוד לא נטען. חולץ מ-train-addition.
- **`shuffleArray`** — היה קיים בקיט אבל לא יוצא מ-`index.ts`; עכשיו מיוצא.
- **טסטים** — `test/audio/{sound,tts,voice-assets}.spec.ts` (31 טסטים, node). הסביבה
  (`Audio`, `speechSynthesis`, `fully`, `fetch`, `AudioContext`) מוזרקת דרך options.

#### החלטות

- **סוג `FullyTts` מינימלי** — העותקים המקומיים הצהירו `declare global { Window.fully }`
  עם interface חלקי, וזה התנגש בהצהרה של הקיט (6 שגיאות `svelte-check` ב-sort-cards,
  train-addition ו-passcode). המודול של הקיט לא מצהיר על `Window` — הוא קורא את
  `window.fully` דרך cast מקומי.
- **התנהגות זהה לעותקים** — `Audio` חדש בכל השמעה, כשלים ב-`console.warn` בלבד,
  Promise שתמיד מתממש.

---

## 2026-11-19 10:45

### שלב 2 בתכנית הפלטפורמה — ContentProvider רב-צירי בקיט, הלוטו עבר אליו

חוזה ה-ContentProvider יצא מהלוטו ל-`learn-booster-kit` והורחב לצירי בחירה (`docs/platform-plan.md` §5), כהכנה ל-find-letter עם אותיות × ניקוד (שלב 3).

#### מה בוצע?

**1. הקיט — `packages/learn-booster-kit/src/content/`**

- `SelectionAxis`, `ProviderSelection`, `ContentProvider<TSettings, TItem>` (`selectionAxes`, `generateDeck`, `isValidCombination`, `getDefaultSelection`...).
- פונקציות טהורות לבחירה ול-deck, כולל מכפלה קרטזית עם סינון; `validateSelection` / `parseSelection` מחזירים `Result`.
- `createContentRegistry` + `resolveGameContent` (הצהרת משחק), `legacyToMultiAxis` (§5.5), `AxisSelector` (§5.6).
- 94 בדיקות חדשות (303 בקיט). מדריך: `packages/learn-booster-kit/docs/content-provider.md`.

**2. הלוטו — `apps/lotto-game`**

- שלושת ה-Providers הומרו ל-Providers טבעיים עם ציר יחיד; מסך הבחירה הוא `AxisSelector` של הקיט.
- הגדרות שמורות v2 → v3 (`contentSelections` / `contentSettings` לכל provider) דרך `registerGameSchema` + `runGameSettingsMigrations` של הקיט.
- 125 בדיקות server עוברות; build עובר.

**3. תיעוד**

- `docs/platform-plan.md` — §4 שלב 3 סעיף 1 סומן כבוצע; §6.4 — החלטת ה-registry.

#### החלטות ארכיטקטורה

- **Registry ב-kit כ-factory + הצהרת משחק** (פירוט ב-platform-plan §6.4).
- **הבחירה מחוץ ל-settings של ה-Provider** — `ProviderSelection` אחיד לכל המשחקים.
- find-letter ו-sort-cards לא נגעו (שלב 3 בהמשך).

## 2026-11-19 10:25

### קיט: `PlayIcon`

אייקון ▶ מלא (`fill="currentColor"`) נוסף ל-`src/ui/primitives/icons/` ומיוצא מ-`index.ts`,
באותו API כמו שאר האייקונים (`size`, `class`). ‏"איפה האות?" משתמש בו בכפתור
ההתחלה של מסך הפתיחה. טסט: `test/ui/primitives/play-icon-ssr.spec.ts`.

---

## 2026-11-19 10:20

### קיט: הרחבות תוספתיות ל-shell ול-CooldownOverlay לקראת מיגרציית find-letter

שלב 1 בתוכנית הפלטפורמה (`docs/platform-plan.md`) מעביר את "איפה האות?"
לקומפוננטות של הקיט. כדי לשמור על המראה של המשחק, נוספו לקומפוננטות props
עם ברירות מחדל שלא משנות את ההתנהגות הקיימת.

#### מה בוצע?

- **`GameShell`** — `background: 'none'` (שקוף, כשהאפליקציה מציירת gradient משלה)
  ו-`layout: 'page' | 'fill'`. ‏`fill` ממלא את ההורה (`h-full`) ונותן ל-`<main>`
  גובה מוגדר, כך שלוח שמחשב את גודלו מ-`height: 100%` לא חורג מהמסך.
- **`HeaderBar`** — `balanced` (ברירת מחדל `false`). כש-`true` לשני הצדדים יש
  רוחב שווה והמרכז ממורכז ביחס ל-header כולו.
- **`StartScreen`** — `background: 'none'`; ל-`primaryAction` נוספו `color`,
  `icon` (snippet מוביל, לפני ה-label) ו-`class`. הכותרת קוראת tokens אופציונליים.
- **`CooldownOverlay`** — `position: 'fixed' | 'absolute'` (ברירת מחדל `fixed`)
  ו-`ariaLabel` ל-alertdialog.
- **Theme** — tokens אופציונליים חדשים: `--theme-text-heading`,
  `--theme-font-size-display` ו-`--theme-font-weight-display`. רק `find-letter.css`
  מגדיר אותם; בשאר ה-themes הקומפוננטה נופלת לברירות המחדל הקודמות. הרשימה
  מתועדת בראש `tokens.css`.
- **טסטים** — `test/ui/shell/shell-ssr.spec.ts` ו-`test/ui/primitives/cooldown-overlay-ssr.spec.ts`
  (14 טסטים, `svelte/server` ב-node; לא דורשים דפדפן).

#### החלטות

- **SSR tests בקיט** — טסטי ה-browser של הקומפוננטות ב-`apps/kit-test-screen` דורשים
  Playwright browser. בדיקות ה-props החדשים רצות ב-node דרך `render` של `svelte/server`
  על ה-HTML שנוצר.
- **tokens אופציונליים עם fallback** — במקום להוסיף token חובה לכל 8 ה-themes.


---

## 2026-05-28 00:00

### סדר בתיעוד — ארכיון, AGENTS.md לכל apps, תוכנית עבודה

סקירת כוללת של כל מסמכי הפרויקט. חמישה מסמכי spec שהסתיימו הועברו לארכיון,
פקודת יצירת app נשמרה, AGENTS.md נוצרו לכל 9 האפליקציות שחסרו,
ותוכנית עבודה כוללת נכתבה לכל הפתוחים.

#### מה בוצע?

**1. ארכיון — `docs/archive/` (5 קבצים)**

- `component-system-spec.md` — spec לבניית component system, בוצע (30 קומיטים)
- `find-letter-config-migration.md` — POC spec, מוזג ולא פעיל
- `migration-system-spec.md` — spec מיגרציות, הושלם (19/19 DoD items)
- `migration-system-verification-report.md` — דוח verification ללא פריטים פתוחים
- `sv-create.md` — פקודה קצרה, לא מסמך

**2. `docs/coding-conventions.md` — הוספת §12**

- פקודת `sv create` המלאה (מ-sv-create.md) נשמרה תחת "יצירת App חדש"

**3. `AGENTS.md` לכל 9 האפליקציות שחסרו**

- נוצרו עם Svelte MCP instructions + הערת סטטוס ייחודית לכל app:
  `find-letter-game`, `jigsaw-puzzle-game`, `kit-test-screen`, `learn-booster`,
  `main`, `passcode-practice`, `read-faster`, `sort-cards-game`, `train-addition-game`
- `wordys-game/AGENTS.md` עודכן — הוסרו כללים ישנים שסתרו את root
  (בעיקר: `&&` מותר vs. האיסור שב-root)

**4. `docs/platform-plan.md` — הוספת §9: משימות פתוחות**

- קריטי/חוב-טכני: `registerGameSchema` ל-find-letter, בדיקת `updateGameSettings` → Result, Svelte warnings
- DRY לא טופל: `sound.ts` ×6, `tts.ts` ×3, `shuffle` שכבר בkit אבל לא בשימוש
- עמידה בכללים: hardcoded Hebrew ב-~8 אפליקציות
- רספונסיביות: טבלת 6 viewports מ-`design-specs.md` + רשימת משחקים לבדיקה
- החלטות ממתינות: `read-faster`, `jigsaw-v1`, `learn-booster`

#### החלטות ארכיטקטורה

- **`design-specs.md` נשאר פעיל** — נמצא שהוא מכיל דרישות viewport שלא הושלמו לכל המשחקים. לא הועבר לארכיון.
- **AGENTS.md של app = דק** — רק Svelte MCP + הפניה ל-root + סטטוס. הכללים המלאים ב-root AGENTS.md.

---

## 2026-05-17 12:30

### Pilot מיגרציה ראשון: find-letter-game משתמש ב-configManager של הקיט

POC להוכחה שהמכניזם של `gameSettings` בפרופיל (שבנה הסוכן המקביל
בקיט) עובד בפועל על משחק חי. הניסוי בוצע על branch ניסיוני
(`experiment/find-letter-config-manager`) ומוזג ל-dev אחרי בדיקה
ידנית מקיפה בדפדפן.

#### מה בוצע?

**1. הרחבת ה-API של הקיט — namespace `configManager`** (1 שורה, additive)

ב-`packages/learn-booster-kit/src/index.ts` נוסף:
```ts
export * as configManager from './lib/config/config-manager';
```

מאפשר ל-consumers לייבא `configManager.X()` במקום named imports
בודדים. ה-flat exports הקיימים נשמרו ל-tree-shaking.

**2. מיגרציית `SettingsStore` של find-letter ל-configManager**

הקובץ `apps/find-letter-game/src/lib/stores/settings.svelte.ts` עבר
שכתוב משמעותי:

- `class SettingsStore` הוסר → `export const settings = $state({...})`
- מקור-אמת יחיד: `makeDefaults()` + `type = ReturnType<typeof makeDefaults>`
- Derivations (`totalCellsInGrid` וכו') נשארות כ-reactive getters
- Echo cancellation דרך `JSON.stringify` compare (אין flag stateful)
- Fast-path: קריאה ישירה מ-`learn-booster-profiles:v1` ב-localStorage,
  כדי שה-settings יופיעו מיד בלי להמתין ל-`boosterService.init` (שטוען
  Google Drive — איטי)
- מיגרציה חד-פעמית מהמפתח legacy `find-letter-game-settings`
- Filter ל-intermediate notifications מהקיט (cache stale)
- **אפס שינוי בקומפוננטות צרכניות** — אותו API ל-`settings.gridSize` וכו'

**3. 6 regression tests חדשים**

`settings.regression.test.ts` מגן מ-3 הבאגים שזוהו בבדיקה:
- toJSON בתוך $state יוצר state_snapshot_uncloneable
- DataCloneError ב-cloneConfig של הקיט מונע sync לפרופיל
- selectedLetterIds כ-proxy שובר structuredClone

**4. מסמכים תכנוניים**

- `docs/find-letter-config-migration.md` — ה-spec ההיסטורי של הניסוי
- `docs/component-system-spec.md` — spec של מערכת הקומפוננטות
  המשותפת (4 חלקים, 30 קומיטים, נכתב ע"י Opus ובוצע ע"י Sonnet
  במהלך אותו סשן)

#### החלטות ארכיטקטורה

- **Adapter pattern, לא Reactive Wrapper בקיט** (אופציה A מתוך 2-3
  שנשקלו): נשאר ה-SettingsStore כ-reactive layer ב-find-letter,
  רק ה-storage backend עבר ל-configManager. הקיט לא ידע על Svelte
  reactivity, וכל משחק עתידי שירצה adapter יעתיק את הקובץ הזה
  ויתאים. אם נמיגר 3+ משחקים — אז שווה להוציא ל-factory בקיט.

- **`learn-booster-profiles:v1` הוא ה-source of truth, לא
  `learn-booster-config`**: ה-cache של הקיט עלול להיות stale
  (מ-buggy $effect שרץ לפני init). הfilter בקובץ שלנו מסתמך על
  הפרופיל הישיר.

- **$state אובייקט יחיד עם getters, לא class עם 9 שדות**: דרישה
  של המשתמש לאיחוד ה-DRY (9 שדות פעם אחת ב-`makeDefaults()`,
  לא 5×9=45). ה-API לצרכן זהה לחלוטין ל-class הישן.

#### מעקפים ופתרונות

- **`$state.snapshot()` לא מכבד `toJSON` ב-object literal**: נכתב
  ב-learnings.md הגלובלי. הפתרון: helper `dataSnapshot()` עצמאי
  שבונה plain object מ-DATA_KEYS.

- **`subscribeGameSettings` יורה סינכרונית מיד עם הרישום**: יוצר
  אתגר ל-init order. הפתרון: ב-callback עם `s === undefined`,
  לאתחל את `lastSyncedJson` ל-snapshot של ה-state הנוכחי, כך
  שה-$effect הראשון יראה "אותו דבר" וידלג.

#### מצב אחרי merge ל-dev

- 3 קומיטים נוספו לdev (`d192770`, `1ebc02f`, `8d6cce4`)
- branch ניסיוני נמחק לאחר merge מוצלח
- production build נבדק בדפדפן (`musicode-find-letter-exp.nue.tuns.sh`)
- אם יש להגר משחקים נוספים — הקובץ של find-letter הוא ה-template

---

## 2026-05-16 16:30

### כללי קוד מאוחדים — `AGENTS.md` + `coding-conventions.md` + `functional-programming.md`

איחוד כללי הקוד למסמכים מרכזיים בעקבות זיהוי פיזור: היו כללים ב-`GEMINI.md` של ה-root, ב-`AGENTS.md` של חלק מה-apps (wordys-game היחיד מפורט, השאר רק Svelte MCP), וב-`apps/read-faster/ללא כותרת.md` (שכלל את החלק המפורט ביותר על FP ו-Result type).

#### מה בוצע?

**1. `AGENTS.md` בשורש (חדש)** — entry point רזה

- תקציר של הכללים הקריטיים (שפה, stack, FP, תהליך עבודה, files)
- 7 "חוקי זהב" חיוביים (החזר Result, השתמש ב-language.ts, וכו')
- הפניות ל-5 מסמכי תיעוד עיקריים
- מבנה הפרויקט בקיצור

**2. `docs/coding-conventions.md` (חדש)** — 11 פרקים על קוד

- שפה ותקשורת (עברית למשתמש, אנגלית לשמות)
- Stack (SvelteKit 5, Tailwind 4, Bun, ArkType)
- TypeScript + Svelte 5 (runes, snippets, onclick, $bindable)
- שמות קבצים (PascalCase / kebab-case / `.svelte.ts`)
- מבנה תיקיות עם co-location
- **תיעוד פר-app** — מסומן כ"בתהליך" (~5/12 apps מכילים `AGENTS.md` עדיין)
- תהליך עבודה עם **3 מודלי אישור לקומיטים**:
  - מודל א — Per-commit (ברירת מחדל)
  - מודל ב — Batch approval (כמה קומיטים יחד עם אישור גלובלי)
  - מודל ג — Session-level autonomous (לסשנים ללא השגחה, ברשות מפורשת)
- בדיקות (עברית מומלץ, אנגלית מקובל, עקביות בקובץ)

**3. `docs/functional-programming.md` (חדש)** — כללי FP

- "Functional Core, Imperative Shell" כעיקרון מנחה
- מה כן: pure functions בלוגיקה (migrate, validate, shuffle, score)
- מה לא: FP אגרסיבי ב-UI / על Svelte runes
- `Result<T, E>` במקום `throw` ב-public API
- ❌ לא Effect.ts / fp-ts / monads
- Composition over inheritance
- Checklist לפני כל פונקציה חדשה
- מצב הפרויקט נכון לעכשיו + יעדי המרה

**4. מחיקת `GEMINI.md` בשורש**

- הוסר. הוא הכיל "Project Rules for Wordy's Game" שעלו עכשיו כפילות עם `AGENTS.md` החדש.
- Gemini CLI יקרא `AGENTS.md` אם `GEMINI.md` לא קיים.

#### החלטות ארכיטקטורה

- **מבנה היברידי: AGENTS.md רזה + מסמכים מפורטים**: בחירה בין מסמך-יחיד גדול לבין AGENTS.md + מסמכים מודולריים. בחרנו במודולרי כי כל מסמך מתחזק את עצמו בקצב משלו (game-design-rules ו-functional-programming השונים בעולמם), וה-AGENTS.md משמש כ-index.

- **FP חכם ולא קנאי**: לא Effect.ts/fp-ts. בעיקר Result type ו-pure helpers. Svelte 5 runes נשארים native (mutable). ה-tradeoff: לא port-able ל-Go (לא יעד פה), אבל גם לא נלחמים ב-framework.

- **ArkType ולא Zod**: הקיט כבר משתמש ב-ArkType. read-faster המליץ Zod, אבל הוא חריג. במונוריפו — ArkType סטנדרט.

- **אסור `&&` באופן מלא**: סתירה בין `GEMINI.md` הישן (התיר `&&`) לבין סקיל `commit` (אסר). הכרענו ל"אסור" כי הוא מאפשר בדיקת פלט בין פקודות.

- **3 מודלי אישור**: per-commit לעבודה בליווי, batch לעבודה רציפה, autonomous לריצות לילה. המודלים נבחרים לפי הסכמה גלובלית בתחילת הסשן, לא פר-קומיט.

#### מעקפים ופתרונות

- **שמות טסטים מעורבים**: סקרנו את כל קבצי הטסט וגילינו שלא כל הטסטים בעברית. במקום לכפות אחידות מלאה, הכלל הוא "עברית מומלצת + עקביות בתוך הקובץ".

---

## 2026-05-16 01:22

### תיעוד פלטפורמיזציה — קביעת תוכנית ארוכת-טווח לאיחוד 12 המשחקים

נקבעו מסמכי ההפניה לתהליך איחוד פלטפורמת המשחקים: כללי עיצוב משותפים, ותוכנית רב-שלבית לפלטפורמיזציה הדרגתית בהשראת Bitsboard.

#### מה בוצע?

**1. `docs/game-design-rules.md` (חדש, 362 שורות)**

- מסמך כללי-עיצוב לכל המשחקים הלימודיים
- 10 סעיפים: booster, AdminGate, sounds, cooldown, TTS, settings, persistence, accessibility, language, debugging
- מקור-אמת לכל משחק חדש או רפקטור משחק קיים

**2. `docs/platform-plan.md` (חדש, 418 שורות)**

- תוכנית 6 שלבים לאיחוד הפלטפורמה: חילוץ קוד משותף → Themes → הפרדת תוכן → Providers → Backend → איחוד דומיין
- ארבע החלטות אסטרטגיות: Composition (Shell משותף → איחוד עתידי), Content (היברידי בסגנון Bitsboard), הגירה (Strangler לפי שכבה), היקף (טכני עכשיו)
- מפת 12 ה-apps עם קטגוריזציה (חלוצים / מועמדים / מקובעים בריאים / חריגים / תשתית)
- סקירת פטרני ContentProvider (Provider של lotto + Data Pack של sort-cards)
- הצעת הרחבה ל-`SelectionAxis` לתמיכה במכפלה קרטזית (עיצור × ניקוד) — מבחן הקצה שיוודא שהמנגנון מספיק לכל משחק עתידי

#### החלטות ארכיטקטורה

- **שני מסמכים נפרדים**: `game-design-rules` הוא ספסיפיקציה ("איך משחק *צריך* להיראות"), `platform-plan` הוא ROADMAP ("איך מגיעים לשם"). הפרדה מאפשרת לעדכן כל אחד בקצב משלו.
- **תיעוד פלטפורמה במונוריפו ולא בקיט**: התוכנית רוחבית ל-12 ה-apps + 2 ה-packages, לא ספציפית ל-`learn-booster-kit`. מקומה הטבעי ב-`docs/` של השורש.

---

## 2026-04-03 22:00

### סקריפט יצירת אודיו עם ElevenLabs V3

סקריפט כללי חדש (shared) ליצירת קבצי אודיו בעברית באמצעות ElevenLabs V3 API — חלופה ל-Gemini TTS הקיים.

#### מה בוצע?

**1. סקריפט ראשי — `scripts/generate-audio-elevenlabs.ts`**

- שימוש במודל `eleven_v3` בלבד — הדור האחרון של ElevenLabs, תומך 70+ שפות כולל עברית
- פלט MP3 באיכות `mp3_44100_128`
- קלט מקובץ JSON חיצוני (פורמט: `[{ filename, text }]`)
- CLI args: `--input`, `--output`, `--voice-id`, `--stability`, `--similarity`
- retry logic על שגיאות 429 (rate limit) ו-500 (שרת)
- דילוג אוטומטי על קבצים קיימים
- תיעוד מלא בעברית בגוף הסקריפט (JSDoc + inline)

**2. קובץ דוגמה — `scripts/example-phrases.json`**

- 5 משפטים לדוגמה בעברית מנוקדת

**3. משתנה סביבה**

- `ELEVENLABS_API_KEY` נוסף ל-`.env`

#### החלטות ארכיטקטורה

- **סקריפט כללי בשורש במקום בתוך אפליקציה**: הסקריפט ב-`scripts/` ברמת המונוריפו כי הוא לא שייך לאפליקציה ספציפית — כל אפליקציה יכולה להכין קובץ JSON משלה ולהשתמש בו
- **קובץ JSON חיצוני במקום מערך בתוך הקוד**: מאפשר שימוש חוזר ללא שינוי הסקריפט
- **ElevenLabs V3 במקום Gemini TTS**: איכות דיבור גבוהה יותר עם טווח רגשי רחב והבנה הקשרית

---

## 2026-03-04 19:00

### learn-booster-kit — תיקון pointer-events במודל ובקונטיינר

תיקון שני באגים ב-CSS של learn-booster-kit שגרמו לקליקים לא מכוונים על אלמנטים מאחורי מודל שקוף.

#### מה בוצע?

**1. תיקון selector ב-BoosterContainer.svelte**

- בעיה: `:global(#learn-booster-root > .fixed)` לא תפס אלמנטים nested, רק ילדים ישירים
- תיקון: הסרת `>` — `:global(#learn-booster-root .fixed)` כדי לתפוס כל צאצא עם `.fixed`

**2. תיקון pointer-events ב-Modal.svelte**

- בעיה: מודל שקוף (`opacity: 0`) עדיין תפס קליקים, חסם אינטראקציה עם רכיבים מאחוריו
- תיקון: `pointer-events: none` במצב נסתר, `pointer-events: auto` במצב `.visible`

---

## 2026-02-26 12:00

### הגדרות טיימר אוברליי — הפעלה/כיבוי + מיקום וגודל בגרירה

הוספת ממשק הגדרות לטיימר ה-Web Overlay, המאפשר למורה להפעיל/לכבות את הטיימר, לבחור את מיקומו על המסך בגרירה, ולשנות את גודלו.

#### מה בוצע?

**1. אחסון הגדרות אוברליי (חדש)**

- מודול `overlay-settings.ts` — אחסון `enabled`, `xPercent`, `yPercent`, `sizePx` ב-localStorage
- סנכרון אוטומטי לאוברליי דרך אירוע `StorageEvent` (same origin, different browsing context)
- ברירות מחדל: מופעל, שמאל-אמצע (6%, 50%), גודל 140px

**2. קומפוננטת הגדרות `OverlayTimerSettings.svelte` (חדשה)**

- Toggle הפעלה/כיבוי הצגת הטיימר
- כפתור "מיקום וגודל הטיימר" — פותח מסך גרירה full-screen עם רפליקת טיימר
- בלון צף קומפקטי בשליש התחתון עם כפתורי +/- לגודל (80-220px) וכפתורי שמור/ביטול
- גרירה באמצעות Pointer Events API (תומך טאצ' ומאוס)

**3. עדכון OverlayTimerPage.svelte**

- מיקום מוחלט מבוסס אחוזים (`position: absolute` + `transform: translate(-50%, -50%)`) במקום flex
- גודל דינמי — SVG ופונט מותאמים ל-`sizePx`
- בדיקת `enabled` — הטיימר מוצג רק כש-`timer.isActive && overlaySettings.enabled`
- האזנה ל-`storage` event לעדכון בזמן אמת מדף ההגדרות

**4. עדכון booster-service.ts**

- בדיקת `loadOverlaySettings().enabled` לפני הגדרת Web Overlay ב-Fully ולפני שליחת פקודות start/stop

**5. שילוב בהגדרות**

- הוספת `<OverlayTimerSettings />` ב-`SettingsForm.svelte` (learn-booster-kit) — כל אפליקציה שמשתמשת בטופס מקבלת אוטומטית
- הוספת `<OverlayTimerSettings />` בהגדרות sort-cards-game

#### החלטות ארכיטקטורה

- **localStorage ולא Config**: הגדרות תצוגה ספציפיות למכשיר, לא הגדרות פדגוגיות. החלפת פרופיל לא צריכה להשפיע.
- **StorageEvent ולא BroadcastChannel**: אין צורך להרחיב את הפרוטוקול הקיים — `StorageEvent` מספיק לסנכרון חד-כיווני של הגדרות.
- **Pointer Events API**: עובד בטאצ' ומאוס, כולל `setPointerCapture` לגרירה חלקה.

#### מעקפים ופתרונות

- **לחיצה על כפתורים מזיזה טיימר**: הוספת `stopPropagation()` על כל pointer events בפאנל הצף, כדי שלחיצה על כפתורי +/- או "שמור" לא תזיז את הטיימר.
- **בלון צף קומפקטי**: עיצוב הפאנל כבלון קטן ב-`bottom: 15%` עם כפתורי +/- במקום slider, כדי לא לחסום את אזור הגרירה.

---

## 2026-02-22 02:45

### עדכון קבצי בדיקות learn-booster-kit לאחר רפקטורינג מבנה src

עדכון `test/src.ts` וכל קבצי ה-spec כדי שיתאימו למבנה הקבצים החדש שנוצר ברפקטורינג קודם (ארגון מחדש לתת-תיקיות `config/`, `video/`, `fully-kiosk/`), ועדכון מפתחות localStorage שהשתנו מ-`gingim-booster-*` ל-`learn-booster-*`.

#### מה בוצע?

**1. test/src.ts — מקור אמת יחיד לנתיבי ייבוא בבדיקות**

- עודכנו כל הנתיבים לאחר הרפקטורינג:
  - `../src/lib/sleep` ← `../src/lib/utils/sleep`
  - `../src/lib/config-manager` ← `../src/lib/config/config-manager`
  - `../src/lib/default-config` ← `../src/lib/config/default-config`
  - `../src/lib/profile-manager` ← `../src/lib/config/profile-manager`
  - `../src/lib/video-loader` ← `../src/lib/video/video-loader`
  - `../src/lib/get-app-list` ← `../src/lib/fully-kiosk/get-app-list`

**2. קבצי spec — תיקון נתיבי vi.doMock ו-dynamic imports**

- `test/get-app-list.spec.ts`: עודכנו מסכות ל-`fully-kiosk/fully-kiosk`, `config/config-manager`, ויבוא דינמי ל-`fully-kiosk/get-app-list`.
- `test/video-loader.spec.ts`: עודכנו מסכות ל-`video/google-drive-video`, `fully-kiosk/fully-kiosk`, ויבוא דינמי ל-`video/video-loader`.
- `test/profile-manager.spec.ts` + `test/profile-manager.migration.spec.ts`: תוקנו ייבואים ל-`config/default-config` ו-`config/profile-manager`.

**3. עדכון מפתחות localStorage בבדיקות**

- `config-manager.spec.ts`: המפתח `gingim-booster-config` ← `learn-booster-config`.
- `config-manager.migration.spec.ts`: עודכנו הבדיקות מ"לפני רפקטורינג" ל"אחרי רפקטורינג" — הבדיקות כעת מוודאות שמירה תחת המפתח החדש ו-null תחת הישן.
- `profile-manager.spec.ts` + `profile-manager.migration.spec.ts`: המפתח `gingim-booster-profiles:v1` ← `learn-booster-profiles:v1`.

#### תוצאה

14/14 קבצי בדיקות עוברים, 106 בדיקות עוברות, 9 todo.

---

## 2026-02-21 00:00

### ייצוא CSS מ-learn-booster-kit — הסרת @source עם path יחסי

הפיכת `learn-booster-kit` לpackage שמייצא את ה-CSS שלו עצמו, כך שאפליקציות צורכות לא צריכות לדעת על מבנה הקבצים הפנימי.

#### מה בוצע?

**1. learn-booster-kit — הוספת CSS export**

- נוצר `src/styles.css` עם `@source '.'` — מורה ל-Tailwind לסרוק את כל `src/`.
- נוסף export רשמי בpackage.json: `"./styles": "./src/styles.css"`.

**2. כל האפליקציות הצורכות**

- הוחלף `@source '../../../../packages/learn-booster-kit'` ב-`@import 'learn-booster-kit/styles'` בכל `layout.css`.
- `kit-test-screen`: עודכן גם ה-alias ב-`vite.config.ts` מ-`src/index.ts` ל-`src/` (ספרייה), כדי ש-`learn-booster-kit/styles` יפנה ל-`src/styles.css` דרך ה-alias.

#### החלטות ארכיטקטורה

- `**@import 'package/styles'` במקום `@source '../node_modules/package'`\*\*: זהו הפטרן המוצהר של Tailwind CSS 4 לספריות — הספרייה מייצאת קובץ CSS עם `@source`, הצרכן עושה `@import`. הفائدה: הצרכן לא צריך לדעת מה מבנה הקבצים הפנימי של הpackage.
- `**@source '.'` ולא נתיב ספציפי\*\*: סורק את כל `src/`, כולל קבצים עתידיים, ללא צורך לעדכן את הconfigs.

---

## 2026-02-19 18:26

### הקשחת lifecycle ב-learn-booster-kit ושיפור ברירת מחדל לווידאו

בוצעו שינויים בספרייה המשותפת `learn-booster-kit` כדי למנוע שימוש בשירות לפני אתחול, לשפר אבחון תקלות בזרימות תגמול, ולעדכן ברירת מחדל למקור וידאו מבוסס Google Drive.

#### מה בוצע?

**1. BoosterService - הקשחת אתחול וניהול מצב**

- נוספה אכיפת אתחול (`ensureInitialized`) לפני גישה ל-`config`, `timer`, `isRewardActive` ולפני רישום controls.
- `init()` מחזיר מופע מאותחל מסוג `BoosterServiceInitialized`.
- התווסף ייצוא type ציבורי `BoosterServiceInitialized` דרך `src/index.ts`.
- נוסף `activeRewardSessionId` כדי לשייך פעולות async לסשן reward ספציפי ולהקטין זליגת מצב בין סשנים.

**2. אבחון Timeout בזרימות Reward**

- נוספה תשתית `startRewardWatchdog` עם payload אבחוני (טיימר, סטטוס מודאל, סימני stall וסיבת חשד).
- חיבור watchdog לזרימות `video`, `site`, `app` עם ניקוי subscriptions/timeout בסיום.
- הורחב watcher של Fully עם `getStatus()` לטובת דיווח מדויק יותר ב-timeout.

**3. ברירות מחדל קונפיגורציה**

- עודכנה ברירת המחדל `video.source` מ-`local` ל-`google-drive` בקובץ `default-config`.

#### החלטות ארכיטקטורה

- **Guard ברמת Service במקום להסתמך על סדר קריאות חיצוני**: נבחרה אכיפה פנימית בשירות כדי למנוע שימוש שגוי גם אם צרכן ספרייה לא ממתין נכון ל-`init`.
- **Watchdog תצפיתי ולא מנגנון ביטול כפוי**: נבחר logging אבחוני במקום force-close, כדי להימנע מהחמרת תקלות UX ולתת שקיפות לצווארי בקבוק אמיתיים בזמן ריצה.

## 2026-02-11 13:00 - עדכוני TTS ו-Kiosk (Train Game)

נוספה תמיכה ב-Fully Kiosk Browser עבור Text-to-Speech ואפשרות לשינוי נוסח השאלה.

### 🚀 מה בוצע

1. **Fully Kiosk Polyfill**:

- נוסף ממשק `FullyKiosk` ומימוש ב-`tts.ts`.
  - המערכת מזהה אוטומטית אם היא רצה ב-Fully Kiosk ומשתמשת במנוע ה-TTS המובנה שלו (אמין יותר בקיוסק).

2. **שאלה ומשוב מפורטים**:

- נוספה הגדרה חדשה: `detailedQuestion`.
  - **משוב הצלחה מפורט**: "נכון! 3 ועוד 3 שווה 6! כל הכבוד!".
  - **חזרה על השאלה בעת טעות**: אם "שאלה מפורטת" פעילה, לאחר טעות המערכת תשאל שוב "כמה זה X ועוד Y?" כדי לחזק את הלמידה.
  - **מקור אמת יחיד (`VOICE_ASSETS`)**: כל קבצי הקול והטקסטים אוחדו לאובייקט אחד ב-`tts.ts`, המאפשר ניהול קל ושימוש ב-TTS כגיבוי לכל חלק חסר.

3. **ממשק משתמש**:

- נוסף מתג (Toggle) בהגדרות לשליטה על "שאלה מפורטת".

---

## 2025-12-24 19:33 - עדכון Workflow לתיעוד פיתוח

עודכנו קבצי ה-workflows של תהליך התיעוד עם הנחיות מפורטות יותר.

### 🛠️ מה בוצע

**1. עדכון `update_walkthrough.md`:**

- **מיקום תיעוד**: הוספת הבהרה - שינויים ספציפיים לפרויקט יתועדו בתוך תיקיית הפרויקט, שינויים חוצי-פרויקטים יתועדו בתיקייה הראשית.
- **הדגשת שעה**: הוספת הערה שחובה לציין תאריך **ושעה** מלאים.
- **קטגוריות חדשות**:
  - **החלטות ארכיטקטורה** - תיעוד למה נבחרה גישה מסוימת על פני אחרות.
  - **מעקפים (Workarounds)** - תיעוד פתרונות לבעיות ספציפיות עם הסבר.

**2. עדכון `commit.md`:**

- הוסרה כפילות תיעוד ה-walkthrough והוחלפה בהפניה ל-workflow הייעודי.

#### החלטות ארכיטקטורה

- **הפרדת תיעוד לפי פרויקט**: החלטה לכתוב תיעוד ספציפי בתוך כל פרויקט (ולא בתיקייה מרכזית) כדי לשמור על קשר הדוק בין הקוד לתיעוד שלו.

---

## 24/12/2025 18:50 - סידור מבנה קומפוננטות (Co-location)

בוצע ארגון מחדש של מבנה הקומפוננטות בכל הפרויקטים בהתאם לעיקרון **Co-location** - מיקום קומפוננטות ייחודיות לדף בתוך תיקיית `_components` ליד ה-Route שלהן.

### 🚀 מה בוצע

1. **הגדרת סטנדרט**:

- נוצר מסמך [docs/component_structure.md](file:///d:/UserProjects/ThzoharHalev/learn-games-project/docs/component_structure.md) המתעד את האפשרויות והסטנדרט שנבחר.

2. **train-addition-game**:

- 8 קומפוננטות הועברו ל-`src/routes/game/_components`
  - `SettingsControls` הועבר ל-`src/routes/settings/_components`
  - נשאר רק `HeaderBar` ב-`src/lib/components` (משותף)

3. **wordys-game**:

- 8 קומפוננטות הועברו ל-`src/routes/(no-settings)/game/[shelfId]/[boxId]/_components`
  - `SettingsControls` הועבר ל-`src/routes/admin/settings/_components`
  - `src/lib/components` נמחק (ריק)

### 📚 הנחיות להמשך

- קומפוננטות בשימוש יחיד: למקם בתיקיית `_components` של ה-Route.
- קומפוננטות משותפות: למקם ב-`src/lib/components`.

---

## 18/12/2025 - העברת רכיבים משותפים לספרייה (Refactor)

### 📦 העברת רכיבים ל-Share Library

הועברו הרכיבים `ProgressWidget` ו-`AdminGate` מתוך `apps/wordys-game` לספרייה המשותפת `packages/learn-booster-kit`.
המטרה היא לאפשר שימוש חוזר ברכיבים אלו בכל אפליקציות הפרויקט.

### 🛠️ שינויים שבוצעו

1. **learn-booster-kit**:

- הוספו הרכיבים `src/ui/ProgressWidget.svelte` ו-`src/ui/AdminGate.svelte`.
- עודכן `src/index.ts` לייצוא הרכיבים החדשים.

2. **wordys-game**:

- הוחלפו הייבואים המקומיים בייבוא מהספרייה המשותפת.

3. **train-addition-game**:

- עודכנו הרכיבים לשימוש ברכיבים המשותפים.

---

## 13/12/2025 - תיקון לולאת בנייה (Build Loop Fix)

תוקנה בעיה שגרמה ללולאה אינסופית בעת הרצת `bun run build`.

### 🐛 הבעיה

שימוש בפקודות `npm run ... --workspaces` בתוך סביבת Bun גרם לרקורסיה אינסופית.

### 🛠️ התיקון

- עודכנו סקריפטים ב-`package.json` הראשי לשימוש בפקודה `bun run --filter '*' ...`.

---

## 13/12/2025 - עדכון נהלי פרויקט ותצורה

עודכנו חוקי הפרויקט (`GEMINI.md`) והגדרות התצורה כדי ליישר קו עם סטנדרטים חדשים של עבודה ושפה.

### 📜 מה בוצע

1. **עדכון נהלי פרויקט (`GEMINI.md`)**:

- **שפה**: הוגדר כי שדות ממשק המשימה יהיו בעברית בלבד.
  - **קוד**: הוסף סעיף המגדיר כי הערות ייכתבו בעברית, שמות באנגלית.

2. **תצורה**:

- עודכן `.gitignore` כך שיתעלם מקבצי לוג.

---

## 13/12/2025 - הגירה למונוריפו (Monorepo)

הושלם בהצלחה תהליך איחוד הפרויקטים למבנה מונו-ריפו (Monorepo).

### 🚀 מה בוצע

1. **יצירת מבנה**: הפרויקט אורגן מחדש עם תיקיות `apps/` ו-`packages/`.
2. **מיזוג היסטוריה**: השתמשנו ב-`git-filter-repo` לשכתוב ההיסטוריה.
3. **גיבוי**: נוצר ענף `original-state-backup`.

### 📂 סטטוס נוכחי

- **ענף ראשי**: `main` (מכיל את המונוריפו המאוחד).
- **גיבוי**: `original-state-backup`.

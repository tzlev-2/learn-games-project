# Learn Booster Kit — יומן פיתוח

## 2026-11-29 23:53 IST — סמלי קופסה, עריכה ומחיקה ל־Wordys

נוספו BoxIcon, PencilIcon ו־TrashIcon עם size/class/currentColor/aria-hidden בחוזה האייקונים הקיים, וייצוא ישיר מהקיט. הם מחליפים סמלי ממשק ב־Wordys; אין שינוי באחסון, בברירות מחדל או בלוגיקת המחזק. check של הקיט,14 בדיקות SSR ו־MCP בשלושת הסמלים עברו. כדי להימנע מעותק dependencies נוסף בזמן מחסור דיסק, עץ המקור משתמש בקישורים לקריאת תלויות root המותקנות; קובצי הקוד עצמם מבודדים בענף משלו. מאמת עצמאי סוקר את החתימות והקומיט; רינדור המידות נבדק בהמשך בצילומי Wordys, ולא מוסק מ־SSR.

## 2026-11-29 23:11 IST — סמלי רכבת ושריר לממשק המשחק

נוספו `TrainIcon` ו־`BicepsIcon` באותו חוזה size/class/currentColor/aria-hidden של סמלי הקיט. הם מאפשרים להחליף את סמלי הכותרת והעידוד ברכבת החיבור ב־SVG, תוך שימור המעטפות, המידות והאנימציות של המשחק. אין שינוי ב־API ההגדרות, במכונת המשחק, בברירות המחדל או באחסון.

check של הקיט עבר,14 בדיקות shell SSR קיימות עברו ו־Svelte MCP נקי בשני הרכיבים. המאמת העצמאי אימת שלוש חתימות והריץ check ו־14 בדיקות SSR — PASS סטטי. הרינדור בגודל המקורי ייבדק בצילומי המשחק אחרי החיבור; אין כאן טענת בדיקת דפדפן לאייקונים מתוך SSR. התאמת הקומיט והבדיקות הרחבות מתועדות בתוצרי S7 לפני המיזוג.

## 2026-11-29 22:51 IST — שימור כיתוב מד ההתקדמות מול CSS מאוחר

כיתוב `ProgressWidget` שומר על אותה התנהגות תגובתית: מוסתר מתחת ל־64rem ומוצג החל מ־64rem. כלל התצוגה עבר מהצירוף `hidden lg:block` ל־CSS ממוקד של הרכיב, כדי שלא יידרס בידי utility בשם `hidden` מגיליון Tailwind נוסף שנטען אחריו. המאמת שחזר בדפדפן label קיים ב־DOM, media תואם, display:none ומסלול254px לעומת237.5px במקור. אין שינוי ב־props, בחישוב ההתקדמות, בצבעים, במידות המעטפת או בסף התצוגה.

check של הקיט עבר,14 בדיקות shell SSR קיימות עברו ו־Svelte MCP נקי. ההרצה הראשונה של SSR השתמשה בשם קובץ שגוי ולא נחשבת בדיקה; ניסיון ממוקד עם הנתיב הקיים עבר. מאמת עצמאי אימת את חתימת הקובץ והריץ check — PASS סטטי. בדיקות התאימות של ששת המשחקים, בדיקת הפריסה בפועל בגדלים מעל ומתחת לסף והתאמת הקומיט נשמרות בתוצרי S6; אין טענת אישור חי לתיקון לפני הפריסה. ייבוא Tailwind כפול נותר חוב נפרד, ללא ניקוי עיצוב רוחבי במשימה הזאת.

## 2026-11-29 22:24 IST — סמל אופציונלי בכותרת מסך ההגדרות

`GameSettingsPage` מקבל `titleIcon` מסוג Snippet כאפשרות נוספת בתוך הכותרת הקיימת. הדבר מאפשר למיון הכרטיסים לשמר את גלגל השיניים המקורי בכותרת כ־SVG; ברירת המחדל ושאר הצרכנים נשארים ללא סמל נוסף. אין שינוי בנתוני ההגדרות, בשמירה, בפרופילים או בגאומטריה של הדף.

check עבר,24 בדיקות מסך ההגדרות עברו ו־Svelte MCP נקי ברכיב וב־fixture. נוספה בדיקה שמוודאת סמל דקורטיבי בתוך H1, כותרת טקסטואלית נגישה אחת ושמירת ההתנהגות ללא prop. בדיקות המאמת והתאמת הקומיט מתועדות בתוצרי S6 לפני המיזוג; אין טענת פריסה מתוך בדיקת היחידה.

## 2026-11-29 22:16 IST — סמלי SVG ותוספת סמל אופציונלי לכותרת הפתיחה

נוספו `StarIcon`, `SparklesIcon`, `TrophyIcon`, `PartyPopperIcon`, `ArrowRightIcon` ו־`FoldersIcon` באותו חוזה size/class/currentColor/aria-hidden של הקיט. הם מיועדים להחלפת סמלי הממשק של מיון הכרטיסים בלי להסיר אנימציות או לשנות את המראה המקורי. `StartScreen` מקבל `titleIcon` מסוג Snippet כאפשרות נוספת בתוך H1 לפני הכותרת; צרכנים שלא מעבירים אותו שומרים על הממשק הקיים. אין שינוי באחסון או בלוגיקת המשחק.

check של הקיט עבר ו־14 בדיקות SSR של ה-shell עברו, כולל כותרת עם סמל ושימור הכפתור והכותרת הנגישה. Svelte MCP נקי בשבעת רכיבי המקור הסופיים; ההצעה על string literal מיותר תוקנה ונבדקה שוב. מאמת עצמאי אימת תשע חתימות והריץ check ו־14 בדיקות SSR — PASS. התאמת הקומיט מתועדת בתוצרי S6 לפני מיזוג, ואימות הרינדור במשחק יושלם לאחר חיבור האפליקציה. אין כאן טענת פריסה או אישור חזותי מתוך SSR בלבד.

## 2026-11-29 21:31 IST — אייקונים לסמלים הקיימים בבוררי הלוטו

נוספו שמונה SVG משותפים: קלפים, זיכרון, פלטת צבעים, אותיות, צורה, ספר, קשת ועיגול. הם מחליפים סמלי אימוג'י קיימים בבוררי מצב המשחק, סוג התוכן ומצב הצבעים, תוך שימור המשמעות והגודל המקוריים. ערכי המטא־דאטה של ספקי התוכן והתוכן הפדגוגי לא שונו. האייקונים משתמשים באותו חוזה `size`/`class` וב־`currentColor`/`aria-hidden` כמו שאר הקיט; אין שינוי לוגיקה, אחסון או תלויות.

check של הקיט עבר על המקור הסופי; Svelte MCP נקי בכל שמונת הרכיבים (שישה בסבב ראשון, שניים בדלתה סופית). מאמת עצמאי אימת תשע חתימות ואת דלתאות הקוד — PASS סטטי. הרינדור בבוררים ובמסך המשחק נבדק כחלק מהמשך S5, ואינו נטען מתוך בדיקות המקור בלבד.

## 2026-11-29 21:15 IST — סמלי מתנה ומצב משחק מהקיט

נוספו `GiftIcon` ו־`GamepadIcon` לרשימת האייקונים המשותפת, עם `size`/`class`, ברירת מחדל 24px, צבע נוכחי ו־`aria-hidden`. הם מיועדים להחלפת סמלי האימוג'י הקיימים בלוטו, באותו גודל ובאותו מקום, בלי לשנות את מסך הניצחון או את המשחק. אין שינוי ב־API ההגדרות, בלוגיקה או בתלויות.

check של הקיט עבר, Svelte MCP החזיר ללא ממצאים בשני הרכיבים, ומאמת עצמאי אימת שלוש חתימות ואת דלתת הייצוא — PASS סטטי. אימות הרינדור והגודל באתר יבוצע במסגרת S5; אין כאן טענת דפדפן או פריסה של האייקונים.

## 2026-11-29 20:54 IST — כותרת מסך ההגדרות לפי המשחק הצורך

`GameSettingsPage` מציג בכותרת הראשית את `title` שכבר מועבר אליו, במקום המחרוזת הקבועה של הקיט. כך find-letter שומר את "הגדרות מורה" של המסך המקורי; passcode ממשיך להעביר "הגדרות" ולכן הכותרת שלו נשמרת. אין שינוי בשמירה, בנתוני הפרופילים, בגודל הפקדים או בחוזה ה־props.

בדיקת הכותרת הקיימת עודכנה לצפות לכותרת ה־fixture שהועברה בפועל. check של הקיט ושל passcode עברו, 23 בדיקות מסך ההגדרות עברו ו־Svelte MCP החזיר ללא אבחונים או הצעות. מאמת Cursor בדק את דלתת הקוד והמבחן והריץ check לקיט — PASS סטטי. אימות H1 ב־find-letter יושלם עם פריסת S4; אין טענת פריסה של תיקון זה לייצור. הממצא הנטען על חפיפת תוויות ארוכות בוטל לאחר שהמאמת תיקן מדידת containers במקום siblings; לא שונה `SettingRow`.

## 2026-11-29 19:38 IST — תצוגת הגדרות v3 ושמירת הטופס הוותיק (S3.4ה)

`GameSettingsPage` ו־`ProfileBar` מציגים עמודת מורה ברוחב `32rem`, כרטיס בחירת פרופיל ותחום בגובה המקורי של v3 וניהול פרופילים בסוף. `SettingRow` מציב את `OverriddenMark` בשורת הכותרת; שם הפרופיל והחזרה לברירת המחדל מוצגים רק בעריכת הפרופיל. תחום כללי מציג את הערכים הכלליים בלי סימון דריסה מטעה, תוך שמירת הדריסה עצמה. המונח ברירת מחדל מתייחס להגדרות הכלליות, ולא לערכי היצרן.

`EmbeddedBoosterFields.svelte` מחבר את פקדי המחזק לתצוגת כרטיס v3 דרך bind לנתוני הטופס הקיימים. מנגנוני autosave, השלמת שמירה, כשל אחסון וניסיון חוזר נשארים ב־`SettingsForm`; גוף הלוגיקה לא שונה. גוף ותצוגת הגרסה של ענף הטופס הוותיק נשמרו זהים במדויק. נוסחים חדשים בשפת הקיט; טוקני תצוגה משלימים רק בערכת passcode, עם fallbacks לערכות הבהירות.

בדיקות UI בודקות שם פרופיל ו־aria של איפוס, מעבר מיקוד יחד עם בחירת תחום, הסתרת פעולות פרופיל במצב ברירת המחדל והיעדר כתיבה בעקבות שינוי תצוגה. בדיקות השמירה וה־legacy הקיימות עברו. תוצאות מלאות, מגבלות האימות החזותי והמשך הבנייה ב־`orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.4e.md`. לא שונו חוזי S1 או נתוני ברירת המחדל.

### איסוף המתזמר — בנייה, פריסה ואימות חי

כל ששת המשחקים עברו `check` על המקור הסופי. עברו תשע בניות סדרתיות: ששת משחקי השורש, passcode עם `LG_BUILD=1`, הפורטל ודוגמת הקיט. טביעות המקור אומתו מול הבניות והפריסה. הפריסה בוצעה רק ל־`lg-passcode/main` ול־`learn-games/integration`; האתר החי הוא https://integration.learn-games.pages.dev/games/passcode/ . כל 15 כתובות הייצור הישנות החזירו 200 עם HTML זהה לבדיקה שלפני השינוי.

בדיקות הקיט המלאות עברו עם 570 pass, אחת skipped ותשע todo קיימות, וב־passcode עברו שש בדיקות. לאחר דלתת התצוגה עברו גם 27 בדיקות UI ממוקדות ובדיקות check של הקיט והמשחק; אבחוני Svelte הקיימים הושוו לבסיס. ביחידות המשחקים האחרים עברו find-letter (42), lotto server (130), wordys server (1) ו־proxy הפורטל (11). ב־train-addition שש assertions עברו אך Unhandled Rejection של שירות מחזק לא מאותחל גרם exit1; אותו כשל שוחזר בבסיס הנקי `2b6f9d7`. הבדיקה אינה מסומנת PASS ולא שונו מכונת המצבים או המבחנים שלה במסגרת S3.4ה; הטיפול מתועד לשלב S7.

ב־Chrome פרטי נפתחו ונצפו מסכי ההגדרות, המשחק והמשוב ב־1024×768 וב־1097×685. 150 בדיקות השוואה מדידה ל־v3 עברו, כולל עמודה 512px, כרטיס סיסמה 204px, רשימת פרופילים 136px, טיפוגרפיה, צבעים, מרכז משוב ומיקום קבוע ללוח. תוקנו שני פערי CSS שנמצאו ברינדור הראשון: select שהתארך בגלל קדימות flex, וכותרת נגישה מוסתרת שיצרה גלילה חיצונית. לא הוקטן הסולם כמו ב־v4/v5. חיצי המקלדת ו־Home/End מסנכרנים גם מיקוד בבחירת תחום, בלי כתיבה לאחסון.

תרחישי S3 ו־S3.1 עברו ב־36 בדיקות חיות: מיגרציית 9876, ברירת מחדל משותפת, דריסת פרופיל וביטולה, רענון ו־AdminGate, חזרה ובית תחת base, יצירה ומחיקה, כשל אחסון וניסיון חוזר. עריכת מחזק נשמרה לפני החלפת פרופיל בתוך 29ms. שתי עצירות מוקדמות היו בחיווט בדיקת המתזמר (מפה חסרה אחרי איפוס וציפייה שגויה ליעד כפתור הבית); החיווט תוקן והריצה הסופית עברה, בלי שינוי קוד מוצר עבורן.

ניגודיות המשוב נמדדה מליבות טקסט וסמלים ורקע בפיקסלי PNG: 14 דגימות בשני הגדלים, מינימום 10.5859:1. בדוגמה ב־slate על רקע צהוב וב־passcode כהה עברו 11 בדיקות חיות ו־16 דגימות ניגודיות: טקסט לפחות 6.5315:1, פקדים לפחות 3.4275:1. סימני שתי תיבות הסימון המשותפות משתמשים ב־CheckIcon וב־`--theme-text-on-brand`, כדי להישאר קריאים בערכות בהירות וכהות. לא שונתה התצוגה הידנית הוותיקה של SettingsForm.

הראיות נשמרות מחוץ לריפו ב־`orchestrator-tasks/learn-games-integration-20261125/`. בדיקות E2E/browser מקומיות לא הורצו ולא הותקן דפדפן; QA בוצע ב־Chrome קיים עם פרופיל זמני ופורט פרטי, ללא שימוש ב־9222. מדיה אמיתית מ־Drive/CDN ופעולות Fully אינן מאומתות בהיעדר env ומכשיר. מאמת עצמאי עבר בדיקת דפדפן נפרדת: 37 בדיקות רגרסיה, 22 בדיקות יציבות בכל מצבי הרמז/הקלדה/משוב, שמונה צילומי מוצר בשני הגדלים וחמש בדיקות דוגמה. צילומי המוצר נפתחו ונצפו גם אצלו. הקבלה החיה היא PASS; התאמת הקומיט נבדקת בנפרד לפני המיזוג. אין התחלה של S4 לפני שער 1.

---

## 2026-11-25 21:11 — אייקון רמז, שגיאת וידאו והדגשה נגישה ב־passcode (`S3.3`)

נוסף `LightbulbIcon` ומיוצא מ־`src/index.ts`, עם אותו חוזה SVG של אייקוני העין: `size`, `class`, ברירת מחדל ו־viewBox של 24, קו `2.2`, `currentColor` ו־`aria-hidden`. `VideoDialog` מציג `XIcon` בגודל 48px במקום סמל אזהרה כאימוג'י. ההודעות הקיימות, בקרי הניגון, הטיימר ואירועי הווידאו לא השתנו; העברית הוותיקה ב־VideoDialog וב־SettingsForm נשארה מחוץ להיקף לפי ההנחיה המאוחדת.

אבחון צבעי הפקדים מצא ש־`GameSettingsFields`, `ProfileBar` ו־`SettingsForm embedded` כבר משתמשים ב־`--theme-brand-primary`, שהוגדר כהה ב־passcode. בערכה זו בלבד שונו שלושה טוקנים: primary לכחול `#60a5fa`, hover ל־`#3b82f6`, ו־on-brand ל־`#0f172a` כדי שהטקסט על הכחול יישאר קריא. יתר טוקני passcode, פלטות הכרטיסים, ערכת slate וגוף `SettingsForm` נשמרו. מצב `embedded=false` והתנהגות הפרופילים הידנית לא שונו. בדיקת `panel-theme.spec.ts` משמרת השוואה לכל יתר טוקני slate ומוסיפה חוזה ניגודיות: הדגשה מול כרטיס כהה לפחות 3:1 וטקסט על ההדגשה לפחות 4.5:1. זו בדיקה מחושבת; ניגודיות בפיקסלים נשארת לאימות המתזמר.

עברו `check` בקיט, ב־passcode ובדוגמה, `tsc -p tsconfig.app.json`, כל 567 בדיקות הקיט ושש בדיקות passcode. כל תשעת רכיבי Svelte שנגע בהם התיקון הכולל נבדקו ב־MCP: שמונה נקיים; אבחוני והצעות `VideoDialog` זהים לבסיס `41ec4cc` אחרי נטרול מיקומים, לרבות SVG סטטי מיובא ומחזור החיים הישן. סריקת טווחי האימוג'י על כל קוד passcode וכל UI הקיט נקייה מסמלי ממשק. הדוח המקורי `s3.2-icons.md` נשמר ללא שינוי; המסירה הכוללת, SHA256 ולוגי הביצוע ב־`orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.3.md` מחוץ לריפו. אין בנייה, דפדפן, פריסה, קומיט או הרחבה ל־`S4` בידי המבצע.

### איסוף המתזמר — בנייה, פריסה ואימות חי

בניות השורש וה־lg עברו והמשחק נפרס רק ל־lg-passcode. ששת תרחישי S3, העין הנגישה בלחיצה/Space/Enter, הסתרה ברענון, כשל אחסון וניסיון חוזר, יצירה ומחיקה ושמירה לפני החלפת פרופיל עברו. המתזמר עבר 47 בדיקות במשחק ועוד עשר במשוב וברמז; המאמת העצמאי עבר 47 ועוד עשר בנפרד. החלפה אחרי עריכת מחזק נמדדה ב־63ms וב־31ms אצל המאמת. קוד מכונת המצבים, אנימציות המשוב וחישובי טיימרי הרמז נשמרו.

צילומים בגודל 1024×768 והשוואות לפני/אחרי נשמרו בתיקיית המשימה. מדידת PNG לתיבות הסימון עברה 3.26:1 מול הכרטיס במשחק ו־4.07:1 במחזק, והסימון הפנימי 4.41:1 מול המילוי; טקסט הפאנל לפחות 6.13:1. צבעי המשוב הישנים לא שונו, וחוב ניגודיות הטקסט שעליהם נרשם להמשך S9. כל 15 כתובות הייצור נשארו זהות לבסיס. QA רץ ב־Chrome פרטי; סרטון Drive אמיתי, CDN ו־Fully לא אומתו בהיעדר env/מכשיר. אין התחלה של S4 לפני אישור שער 1 המחודש.


---

## 2026-11-25 20:59 — אייקוני עין וכותרת הגדרות ללא אימוג'י (`S3.2-icons`)

נוספו `EyeIcon` ו־`EyeOffIcon` ב־`src/ui/primitives/icons/` וייצוא משניהם ב־`src/index.ts`. הם משתמשים באותו חוזה של האייקונים הקיימים: `size` ו־`class`, גודל ברירת מחדל ו־`viewBox` של 24, `currentColor`, קו `2.2` עם קצוות וחיבורים מעוגלים ו־`aria-hidden="true"`. ב־`GameSettingsPage.svelte` הוסר גלגל השיניים; הכותרת מציגה רק `language.settings.title`.

נקראו ונסרקו כל קובצי הייצור במניפסט `s3.2-candidate-final-manifest.json`, וכן קובצי המקור הנוספים שנגע בהם התיקון. סריקת טווחי האימוג'י אינה מוצאת עוד סמלי ממשק בקבצים אלה. `svelte-autofixer` נקי בשני האייקונים, בכותרת וב־`PasscodeField` הצורך אותם. לאחר אישור מוכנות התלויות מהמתזמר עברו `check` בקיט, ב־passcode ובדוגמה, `tsc -p tsconfig.app.json`, כל 566 בדיקות הקיט ושש בדיקות passcode. בדיקות הקיט דרשו תחילה `check` בדוגמה ליצירת `.svelte-kit/tsconfig.json` החסר בעץ החדש; הניסיון החוזר עבר ללא שינוי קוד. תשע אזהרות היישומים מצביעות על ארבעה קובצי קיט שזהים לבסיס `41ec4cc`. לא נוספו בדיקות עבור ההחלפה החזותית. בנייה, דפדפן, צילום, פריסה וקומיט נשארים באחריות המתזמר; התיקון אינו מרחיב את ההיקף ל־`S4`. מסירה וטביעות הקבצים: `orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.2-icons.md` מחוץ לריפו.

---

## 2026-11-25 20:24 — החזרת כרטיסי הגדרות שקופים לפי ערכת המשחק (`S3.2`)

### מה בוצע?

- הפאנל הלבן מ־`S3.1` הוחלף במראה שאושר לפי מסך passcode המקורי: `GameSettingsPage` מציג כותרת "הגדרות" עם גלגל שיניים ישירות על הרקע, כפתור חזרה קטן ועמודה ברוחב מרבי `36rem`. כל `SettingRow` הוא כרטיס עצמאי, עם רדיוס `1rem`, ריפוד `1.25rem`, ריווח `0.75rem`, כותרת `18px/700`, תיאור `14px` וערך `16px`.
- `tokens.css` מגדיר שתי פלטות קבועות לשישה תפקידים: רקע וגבול כרטיס, טקסט ראשי ומשני, רקע וטקסט שדה. כל עשר הערכות בוחרות גוון אחד לכל ששת התפקידים. ערכת `passcode` החדשה משמרת את טוקני `slate` ואת דריסות ה־header, ובוחרת פאנל כהה; `slate` ושאר הערכות בוחרות פאנל בהיר. `read-faster` נשארת בהירה לפי `--theme-surface-base: oklch(0.98 0 0)` והגרדיאנט הבהיר ב־`apps/read-faster/src/app.css`.
- `ProfileBar` מספק שני snippets מאותו מצב, מאזין ובקר פעולות: בחירת פרופיל ותחום בראש המסך כשהפרופילים מופעלים, וניהול פרופילים תמיד בסוף. אין כפתורי ניהול בפס העליון. כשהפרופילים כבויים, נשאר רק כרטיס הניהול עם המתג. בקר השמירה, הבחירה, היצירה והמחיקה נשמר ללא שינוי.
- `SettingsForm` מקבל צבעי פאנל רק כשהוא משובץ. גם פקדי מספר, טקסט, URL ובחירה, תצוגת האפליקציה, אפשרות פס ההתקדמות, כפתור התצוגה והעזרה מקבלים את הטוקנים. `Settings` ו־`embedded=false` שומרים את העיצוב וההתנהגות הידניים; טופס משובץ עצמאי שומר בחירה ידנית וחיווי שמירה כפי שהיה ב־`S3.1`. שדות המשחק בדוגמאות וב־passcode משתמשים גם הם בטוקני השדה.

### בדיקות והחלטות

- `bun run check` בקיט, `tsc -p tsconfig.app.json`, ובדיקות `check` של passcode והדוגמה עברו; שתי בדיקות היישומים נשארו עם תשע אזהרות קיימות וללא שגיאות. `bun run test` בקיט: 566 עברו, אחת דולגה ותשע `todo` קיימות; בדיקות passcode: שש עברו.
- `test/ui/theme/panel-theme.spec.ts` מכסה את ערכי שתי הפלטות, ששת התפקידים בכל ערכה כולל ערכות עתידיות, טעינתן, ושימור `slate` ב־`passcode` פרט לגוון. בדיקת המבנה ב־`test/game-settings-page.spec.ts` מפנה ל־`BRIEF.md §S3.2.3` ומוודאת שניהול הפרופילים בסוף; נשמרו בדיקות `S3.1` לשמירה לפני החלפה, כשל ושחזור, יצירה ומחיקה, תחומים וחיווי `Result`.
- `Svelte-MCP` ותיעוד snippets/CSS נבדקו מול השרת הרשמי. `svelte-autofixer` נקי בכל יתר הרכיבים ששונו; חמשת אבחוני `SettingsForm` והצעות אפקטי ה־IO זהים לבסיס לאחר נטרול מספרי שורות. השוואת AST של ששת גופי הסקריפט ושל פעולות `ProfileBar` מאמתת שלא שונתה לוגיקת השמירה. לא שונתה שכבת config או API.
- התוצר, לוגי הבדיקות ומניפסט SHA256: `orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.2.md` מחוץ לריפו. בניות שורש/lg, פריסה, בדיקות חיות, צילומי ההשוואה ומדידת ניגודיות על הרקע בפועל מועברים למתזמר לפי חלוקת העבודה. בדיקות Node/jsdom אינן ראיית צבע או גאומטריה בדפדפן. `S4` עדיין ממתין לשער 1.

### איסוף המתזמר — בנייה ואימות חי

שלוש הבניות עברו: passcode לשורש, passcode ל־lg והדוגמה. קובצי המוצר תואמים בטביעות למקור שנמסר. passcode נפרס רק ל־lg-passcode ונבדק דרך https://integration.learn-games.pages.dev/games/passcode/ . root עבר 37 בדיקות במשחק, עשר בדוגמה ושלוש בדיקות סגנון על תשעה פקדי web פנימיים, כולל placeholder ומתגים. ששת תרחישי S3 עברו שוב; מעבר פרופיל 91ms אחרי עריכת המחזק שמר את השינוי, וכשל אחסון וניסיון חוזר לא איבדו טיוטה.

צילומי מקור/חדש, מצבי פרופילים, מחזק וניהול בסוף נשמרו ב־1024×768 בתיקיית המשימה מחוץ לריפו; תמונת ההשוואה 2048×768 מחברת את המקור משמאל לחדש מימין ללא עיבוד, ובדיקת פיקסלים מאמתת זאת. דגימת פיקסל הכרטיס המורכב מול הטקסט הראשי והמשני עברה בראש ובתחתית הרקע הכהה ועל הצהוב; המינימום 6.13:1 מול יעד 4.5:1. כל 15 כתובות הייצור נשארו עם HTML זהה לבסיס. המאמת העצמאי השלים check/tsc, 566 בדיקות קיט ושש בדיקות passcode; האימות העצמאי הסתיים ב־PASS עם 50 בדיקות חיות, מעבר בתוך 60ms, בדיקת פיקסלי ניגודיות, השוואת הצילומים ו־15 כתובות ייצור ללא שינוי; התאמת הקומיט נבדקת לפני המיזוג. ללא בדיקת Drive/Fully אמיתיים בשל env ומכשיר חסרים.

---

## 2026-11-25 19:00 — פאנל הגדרות אחיד והחלפת פרופיל אחרי שמירה (`S3.1`)

`GameSettingsPage` מציג מעטפת גלילה שקופה ופאנל ממורכז ברוחב מרבי `42rem`. הכרטיסים, הטקסט והגבולות משתמשים בצבעים קבועים; רק צבע ההדגשה נלקח מ־`--theme-brand-primary` עם חלופה `#4f46e5`. בורר התחום נמצא בתוך כרטיס הפרופיל, וכותרת המחזק כוללת את שם הפרופיל כשהפרופילים מוצגים.

נוסף `SettingRow<T>` עם תווית, תיאור אופציונלי, `key` ו־`settings` אופציונליים, `control: Snippet` ו־`wide` לפקד שנפרס מתחת לכותרת. השורה מציגה בעצמה את סימון הדריסה והאיפוס; `OverriddenMark` נשאר רכיב פנימי שלה והוסר מהייצוא הראשי. passcode, הדוגמה וה־fixtures עברו לשורות. אין שינוי ב־`GameSettingsHandle`.

`ProfileBar` מקבל מצב `immediate`: במסך החדש בחירה מפעילה את הפרופיל רק לאחר `await form.saveProfile()`. יצירה שומרת קודם את הטיוטה; מחיקת פרופיל פעיל שומרת ומפעילה פרופיל חלופי לפני המחיקה. תוצאת כשל מונעת החלפה ושומרת את הטיוטה ואת הבחירה המקורית. הטופס מסדר שמירות ממתינות, משלים גם עריכות שנעשו במהלך השמירה, ובודק במפורש `persistProfilesState().isOk()` משום שמסלול המחזק הישן בולע כשל אחסון. חיווי "נשמר" מופיע ב־`role=status` לכשתי שניות רק אחרי כתיבה מוצלחת ושינוי ממשי; החלפת תחום או פרופיל ללא עריכה אינה מפעילה אותו.

המצב המיידי מופעל רק מ־`GameSettingsPage`; גם `SettingsForm` משובץ שעומד בפני עצמו ממשיך לבחור פרופיל ידנית. חיווי ההצלחה הישן נשמר בטופס העצמאי. חיווי שמירת משחק מתקבל מ־`useGameSettingsSaveStatus` דרך Svelte context: הצרכן מוסר לו את ה־`Result` של `set`/reset, ורק `isOk()` מפעיל את החיווי. ביטול דריסה משתמש באותו חיבור. אין כתיבה מתוך listener ואין flush נוסף לצורך חיווי בלבד; בדיקת רגרסיה מאמתת כתיבה אחת למפתח הפרופילים. עזר ה־UI נמצא במודול של `GameSettingsPage.svelte` ונגיש דרך subpath קיים, בלי שינוי בחוזה הידית או בקונפיגורציה.

המצב הידני של `ProfileBar` נשאר ברירת המחדל ב־`SettingsForm embedded={false}`: בחירה, "החל פרופיל", "שמור לפרופיל הנוכחי", dirty ואישור הוויתור נשארים, וכן "שמור וסגור". הטקסטים החדשים מרוכזים ב־`src/ui/language.ts`; גוף המחרוזות הישן נשאר בהיקפו.

בדיקות: בדיקות Node/jsdom מכסות שמירה מושהית לפני החלפה, עריכה נוספת בזמן השמירה, כשל `updateConfig`, כשל `setItem` של מפתח הפרופילים, שמירת הטיוטה וניסיון חוזר, יצירה ומחיקה (כולל כשל שמירה שמונע החלפה ומחיקה, ושחזור ניסיון מוצלח), כשל כתיבת משחק חד־פעמי שאינו גורר retry נסתר או חיווי שווא, עצמאות תחומי המשחק והמחזק, זמן חיווי השמירה, פקדים ואיפוס ב־`SettingRow` ותאימות המסך הידני כולל סגירה אחרי שמירה. הלוגים, תוצאות `check`/TypeScript וה־SHA256 הסופיים נמצאים ב־`orchestrator-tasks/learn-games-integration-20261125/artifacts/s3.1.md` מחוץ לריפו. `svelte-autofixer` נקי ברכיבים החדשים ובצרכנים; חמשת אבחוני הטופס הישן קיימים גם בבסיס ונבדקו מולו. הצעות effects נבחנו כפעולות IO וסנכרון הכרחיות.

אימות סופי (2026-11-25 19:29): 553 בדיקות קיט עברו, כולל כשל מחיקה וכשל כתיבה חד־פעמי. check בקיט ובצרכנים, tsc ושלוש הבניות עברו. מאמת נפרד בדק את הקוד, הבדיקות ודלתת המסך, ועבר 41 בדיקות חיות. הפאנל נמדד ב־672px ובצבעים הקבועים על שני רקעים; תצלומי 1024×768 כוללים דריסה וביטולה. שרת הדוגמה והמנהרה הזמניים נסגרו. בדיקת Svelte נוספת נשארה עם private Props ב־SegmentedControl הקיים בלבד, לעומת שלוש שגיאות בבסיס; check הרגיל עובר. אין env או Fully לאימות סרטון אמיתי ומכשיר. `S4` ממתין לשער 1 מחדש.

---

## 2026-11-25 17:35 — מסך הגדרות משותף (`S2`)

### מה בוצע?

- נוסף `GameSettingsPage<T>` עם `title`, `onBack`, `settings: GameSettingsHandle<T>`, `gameSection: Snippet<[GameSettingsScope]>`, `config` ו־`handleShowVideo`. המסך מציג כותרת וחזרה, `ProfileBar`, בורר תחום כשהפרופילים גלויים, הגדרות משחק וטופס מחזק משובץ. אין בקיט תלות ב־`$app/navigation`.
- שורש המסך הוא `div`, עם משטח `--theme-surface-base` מול `--theme-text-primary`, כך שניתן להרכיב אותו בתוך `GameShell` שמספק `main` ומסגרת כהה. `height:100%`, `min-height:0`, `overflow-y:auto` ו־`box-sizing:border-box` משאירים את התוכן נגיש בגלילה במסגרת בגובה מוגבל; `align-content:start` מונע מתיחת מקטעים כשיש מקום פנוי.
- ניהול הפרופילים חולץ ל־`ProfileBar`: בחירה והחלה, שמירה לפרופיל הפעיל, יצירה מהטיוטה ומחיקת פרופיל שאינו פעיל. מתג "הצג פרופילים" נגיש גם כשהפרופילים מוסתרים; מוסתר רק תוכן הניהול. נשמרות התראת שינויים שלא נשמרו והדרישה לאישור לפני החלפה שמוותרת עליהם.
- נוסף `OverriddenMark<T>` עם `key`, `settings` ו־`children`, להצגת דריסה ולביטול שדה בודד; `GameSettingsPage` מציג ביטול של כל דריסות המשחק. `override-keys-store.ts` מחבר את התראות הידית למינוי Svelte שמתנקה עם הרכיב. שגיאות ביטול מוצגות בלי להשליך חריגה.
- `SettingsForm` מקבל `showProfiles=true` כברירת מחדל. המסך החדש מעביר `false`; `Settings.svelte` והצרכנים הקיימים ממשיכים להשתמש בברירת המחדל. הטופס חושף `getProfileConfig`, `applyProfileConfig` ו־`saveProfile` לחיבור פס הפרופילים לטיוטת המחזק. החלפת פרופיל מרעננת את הטיוטה ואת זמן המחזק; העדכון דרך `configManager.updateConfig` ממשיך לעדכן את המחזק הפעיל.
- בטעינה קרה המסך מאתחל את טופס המחזק מהפרופיל שכבר נטען, גם אם `configStore` טרם סיים אתחול ומכיל ברירות מחדל; כך השמירה האוטומטית אינה דורסת מחזק שמור. נוספה בדיקה שנכשלה לפני התיקון ועברה אחריו.
- טיוטת המחזק כוללת גם את משך ההצגה לצורך dirty ושמירה אוטומטית. טיימר שמירה ממתין מתבטל בהחלפת פרופיל ואינו כותב את הטיוטה הקודמת לפרופיל החדש; כשל שמירה אינו מנקה dirty.
- מחרוזות הרכיבים החדשים מרוכזות ב־`src/ui/language.ts`; יתר המחרוזות הישנות בטופס נשארו בהיקפן הקיים. שלושת הרכיבים החדשים מיוצאים מ־`src/index.ts`.

### בדיקות

- `bun run check` ו־`tsc -p tsconfig.app.json` עברו. `bun run test`: 538 עברו, בדיקה קיימת אחת דולגה ותשע קיימות מסומנות `todo`.
- נוספו שמונה בדיקות UI ב־`test/game-settings-page.spec.ts`: מתג כשהפרופילים כבויים, שינוי תחום ללא כתיבה, דריסות ואיפוס שדה/כולן, התראת dirty וסנכרון המחזק בהחלפה, יצירה/בחירה/שמירה/מחיקה דרך `Settings` הישן, `showProfiles=false`, שמירת משך מחזק אוטומטית וכשל שמירה ששומר טיוטה, וכן טעינה קרה לפני אתחול מאגר המחזק. תרחישים קרובים מאוגדים באותה בדיקה.
- לאחר התאמת המעטפת, שמונה בדיקות ה־UI הורצו שוב ועברו כשה־fixture מורכב בתוך `GameShell layout="fill"`, במעטפת המדמה מסגרת כהה עם גובה מוגבל. נבדק גם `main` יחיד. בדיקות הקיט, TypeScript והדוגמה הורצו שוב; גאומטריית הגלילה וקריאות ה־theme אומתו בנפרד בדפדפן בידי המתזמר, משום ש־jsdom אינו מחשב layout.
- דוגמת ההגדרות וה־layout ממתינים לאותה הבטחת אתחול לפני יצירת טופס המחזק; שלוש בדיקות נוספות מכסות הבטחה משותפת, טעינה מושהית ושגיאת אתחול, כדי למנוע שמירה מוקדמת של ברירות מחדל.
- בוצע `svelte-autofixer` לכל קובץ Svelte חדש או שונה, מול Svelte המותקן `5.51.3`. הרכיבים החדשים והדוגמה נקיים מאבחונים ומהצעות. ב־`SettingsForm` נשארו אבחונים והצעות בקוד ישן; בדיקת הבסיס באמצעות אותו כלי אישרה שהאבחונים הללו קדמו לשינוי, ולא הורחב התיקון לגוף הישן.
- הדוגמה ב־`apps/kit-test-screen/src/routes/showcase/settings/` נבנתה ועברה אימות חי בידי המתזמר: שלושה מצבי פרופילים, כללי מול דריסות, איפוס, רענון ומחזק נפרד. צילומי 1024×768 כוללים גם slate וגלילה עד סוף הטופס במסגרת מוגבלת. הלוגים ודוח המסירה ב־`orchestrator-tasks/learn-games-integration-20261125/` מחוץ לריפו.

### מעקפים ופתרונות

- בורר התחום משנה מצב תצוגה בלבד; ערכי המשחק אינם מועתקים אוטומטית לשכבה הכללית. כשהפרופילים מוסתרים, `gameSection` מקבל תמיד `general` והדריסות הקיימות ממשיכות לחול על המשחק.
- `Svelte-MCP` נגיש דרך ה־helper שסיפק המתזמר. הצעות כלליות בנוגע ל־effects שבטופס הישן נבחנו מול פעולות IO וסנכרון עם מנהל הפרופילים; הן אינן הצדקה להחלפתן ב־`$derived`.

---

## 2026-11-25 17:22

### שמירת חוזה Result גם כשקלט ההגדרות אינו ניתן לשכפול

`GameSettingsHandle.set` שכפל את המיזוג לפני כניסה לאימות, ולכן `Proxy` בקלט גרם ל־`DataCloneError` במקום `err`. המיזוג מועבר כעת לאימות, והשכפול נשאר בתוך הטיפול בשגיאה. לא שונו חתימות או ערכי הגדרות.

נוספה בדיקה לכל אחד מהתחומים `general` ו־`profile`: הפעולה מחזירה `err`, והזיכרון וה־localStorage נשארים כפי שהיו לפני הכתיבה. 527 בדיקות היחידה עברו; `bun run check` והידור `tsconfig.app.json` עברו. רכיבי UI ממשיכים להעביר ערכים פשוטים או snapshot כשנדרש.

---

## 2026-11-25 17:03 — הגדרות כלליות ודריסות פרופיל (`S1`)

הגדרות המשחק נשמרו כמסמך מלא בכל פרופיל, וטעינתן התחילה רק בזמן אתחול המחזק. נוספה שכבת הגדרות עם טעינה סינכרונית, לפני ציור המשחק ולפני `boosterService.init`.

- `src/lib/config/game-settings.ts`: `defineGameSettings` מחזיר `GameSettingsHandle<T>` עם `get`, `getGeneral`, `getOverride`, `overriddenKeys`, `set`, `clearOverride`, `subscribe`; הטיפוסים `GameSettingsScope` ו־`GameSettingsDefinition` מיוצאים מהקיט. `migrate` הוא צעד לגרסה הבאה כמו ב־`registerGameSchema`; `migrateLegacy` ממיר מסמך מהמפתח הפרטי למסמך בגרסה הנוכחית.
- `state v3`: `generalGameSettings` מכיל מסמכים מלאים; `profile.gameSettings` מכיל רק דריסות חלקיות. הפונקציות הטהורות `resolveGameSettings`, `diffSettings`, `migrateStateV2toV3` ב־`game-settings-core.ts` מיוצאות מהקיט. המיזוג שטוח: אובייקט מקונן מוחלף בשלמותו.
- מיגרציית `v2→v3`: הגדרות הפרופיל הפעיל נעשות כלליות; לאחרים נשמר ההפרש. מיגרציות משחק רצות על מסמך מלא, ואז מחושב ההפרש מחדש, כדי ששדות ברירת מחדל חדשים לא יהפכו לדריסות. כשל במיגרציה של משחק שומר את הרשומות המקוריות ואת שאר הפרופילים.
- מעבר ממפתח פרטי: קריאה, מיגרציה ו־ArkType, שמירת ה־state כולו ב־`setItem` אחד, ורק אז מחיקת המקור. תוכן לא תקין נשמר ב־`:invalid-backup`; כשל כתיבה משאיר את המקור ואת הערכים שבזיכרון, והניסיון חוזר בטעינה הבאה. יעד קיים גובר על המקור גם אחרי קריסה בין כתיבה למחיקה.
- `learn-booster-config` נקרא רק לזריעת פרופיל ראשון כשאין state פרופילים, ונמחק רק אחרי שמירת state מוצלחת. עדכוני מחזק אינם כותבים למראה. מעבר `gingim-*` הקיים נשמר. `loadConfigFromStorage`, `saveConfigToStorage` וממשק הגדרות המשחק הישן נשארו כעטיפות `@deprecated`; הגדרות המשחק הישנות פועלות בשכבה הכללית.
- `exportProfiles` כולל את הכללי ואת הדריסות; `importProfiles` מקבל `v2` דרך אותה מיגרציה, וב־`v3` מאמת את המסמך לפני שינוי state. כשהפרופילים מוסתרים, כתיבה נעשית לכללי והדריסות הקיימות עדיין חלות.

אימות: `bun run test` — 525 בדיקות עברו, אחת דולגה ותשע `todo` קיימות; `bun run check` — עבר, ללא שגיאות או אזהרות; `tsc -p tsconfig.app.json` — עבר; הידור בדיקות החוזה כצרכן TypeScript — עבר. הבדיקות מכסות את המיזוג, התחומים, ביטול דריסות, התראות, טעינה לפני אתחול, שלושה פרופילים, ארבעת מקרי המעבר, קריסה וטעינה חוזרת, כשלי אחסון, פרישת מפתח המראה, ייבוא/ייצוא ו־SSR. לא הורצו דפדפן, בדיקות מקצה לקצה, בנייה או פריסה בשלב זה. לא נגעו ביישומים או ברכיבי הממשק.

---

## 2026-11-25 16:59

### טיימר האוברליי זמין רק בתוך Fully

`OverlayTimerPage` בודק `isFullyKiosk()` לפני רינדור ולפני פתיחת מאזיני הטיימר. מחוץ ל־Fully הוא מפעיל callback אופציונלי `onUnavailable`, עם ברירת מחדל של החלפת כתובת לשורש; היישומים מספקים `goto('/', { replaceState: true })`. כך הבדיקה חלה גם על המיון, והקיט נשאר ללא תלות ב־SvelteKit. סעיף הגדרות טיימר האוברליי ב־`SettingsForm` עטוף בבדיקת Fully הקיימת.

`bun run check` עבר; Svelte MCP בדק את רכיב הטיימר ללא ממצאים. אבחוני `SettingsForm` זהים לבסיס. בדיקה בתוך Web Overlay דורשת טאבלט ואינה זמינה במכונה.

---

## 2026-11-25 11:56 — `IconButton variant="floating"`

#### למה

כפתור ההגדרות נראה אחרת בכל משחק, כי צבעי `subtle` באים מה-theme, ולוטו ו-Wordy's הוסיפו עיצוב פרטי. כפתורי "כרום" (הגדרות, בית) צריכים להיראות זהים בכל המשחקים, גם על רקע בהיר וגם על `HeaderBar` כהה.

#### מה נוסף

- **`src/ui/primitives/IconButton.svelte`** — variant רביעי `floating`: `bg-white/80 backdrop-blur-sm text-slate-600 shadow-lg`, hover ל-`bg-white text-slate-900`. לא משתמש ב-tokens של ה-theme בכוונה; `color` לא משפיע עליו. שאר ה-variants לא השתנו.

#### בדיקות

מקרה חדש ב-`apps/kit-test-screen/src/lib/primitives/IconButton.svelte.test.ts` (data-variant, הקלאסים, בלי `bg-surface-sunken`). לא רץ במכונה — הדפדפן של Playwright לא מותקן. `bun run check` בקיט: 0 שגיאות.

## 2026-11-20 15:10 — Theme "lotto"

#### למה

הלוטו עובר לקומפוננטות ה-shell של הקיט (`GameShell`, `HeaderBar`, `ScoreBadge`, `IconButton`, `Button`). צריך theme שממפה את המראה שלו: אינדיגו/סגול, ירוק לפעולות "המשך", גופן המערכת.

#### מה נוסף

- **`src/ui/theme/themes/lotto.css`** (`[data-theme='lotto']`) — כל ה-tokens של theme ברירת המחדל. הערכים הם צבעי Tailwind 4 (oklch) שהלוטו השתמש בהם: primary = indigo-600, secondary = green-500, sunken = indigo-50, border-subtle = indigo-100, כותרת = indigo-800 (`--theme-text-heading`), גופן = `font-sans` של Tailwind.
- **Radius 4/8/16px** — הערכים שהלוטו קיבל בפועל לפני ה-theme (נמדד ב-build של הבסיס: `--radius-lg` = 16px, `--radius-md` = 8px, מ-theme ברירת המחדל). כך אף `rounded-sm/md/lg` במשחק לא משתנה (ראו p5, open issue 2).
- `styles.css` מייבא את ה-theme; `kit-test-screen` — אפשרות "Lotto" בבורר ה-theme.

#### בדיקות

`test/ui/theme/lotto-theme.spec.ts` (4): scope, כל ה-tokens של ברירת המחדל קיימים, radius כמו ברירת המחדל, import לפני `tokens.css`. קיט: 450 → 454.

## 2026-11-19 10:50 — Provider משותף "אותיות וניקוד" + הרחבות ל-AxisSelector (שלבים 3–4 בתכנית הפלטפורמה)

#### למה

שלב 4 בתכנית הפלטפורמה: תוכן אחד שרץ על כמה משחקים. find-letter ("איפה האות?") והלוטו צריכים לצרוך את אותו מאגר אותיות × ניקוד — אותם פריטים, אותם צירים, אותם חוקים. המאגר ישב בתוך find-letter (`src/lib/data/`, `utils/pair.ts`, `utils/letters.ts`).

#### מה נוסף

- **`src/content/providers/hebrew-letters/`** — ה-Provider `hebrewLettersProvider` (`id: 'hebrew-letters'`), שני צירים: `letters` (26, `minSelected: 2`) × `vowels` (10, `minSelected: 1`); deck קרטזי (`generateCartesianDeck`); `isValidCombination` (מזהה לא מוכר / סופית + שווא-עיצור); `getSpeakText`; `areItemsSimilar`; `LetterPairContent.svelte` כ-`renderComponent`. המאגר (אותיות, ניקודים, `makePair`, צמדי דמיון, מיפוי TTS) הועבר מ-find-letter בלי שינוי ערכים.
- **ייצוא ב-subpath** `learn-booster-kit/content/hebrew-letters` (`package.json` → `exports`) — לא דרך `src/index.ts`, כדי לא להעמיס שמות תוכן על ה-root export.
- **`AxisSelector`** (additive): `enforceMinSelected` (חסימת ירידה מתחת ל-`minSelected`, "נקה" משאיר מינימום) ו-`defaultSelection` + `labels.reset` (כפתור "ברירת מחדל"). ברירות המחדל שומרות על ההתנהגות הקודמת.
- **`selection.ts`**: `axisFloor`, `toggleAxisItemWithinMinimum`, `clearAxisToMinimum` (טהורות).
- **`config-manager.updateGameSettings`** כותב את ה-`currentVersion` הרשום של המשחק (`getRegisteredGameSchemaVersion` ב-`migrations.ts`). קודם נכתבה תמיד הגרסה הקיימת או 1, כך שנתונים עדכניים סומנו v1 והמיגרציה רצה עליהם שוב בטעינה הבאה. רלוונטי עכשיו כי find-letter נרשם (`registerGameSchema`).

#### החלטות

- **בקיט ולא package תוכן נפרד** — בלי תלות חדשה ובלי שינוי `bun.lock`; subpath נפרד; חריג מוצהר לכלל "בלי עברית בקיט" (חבילת תוכן, מחרוזות ב-`language.ts` שלה, שמות ניתנים להחלפה ב-`createHebrewLettersProvider({ labels })`). פירוט: `docs/content-provider.md` §7.3.
- **צירופים בלי הקלטה לא נפסלים** — א/ע + שווא/עיצור מושמעים ב-Web Speech כמו קודם (`tts-production-plan`). `hasRecordedSpeech` חושף את המידע.
- **מזהים יציבים** — מזהי הציר הם ה-`legacyCardId` וה-`VowelCode` שכבר נשמרו בהגדרות find-letter, כך שהמיגרציה שם היא העברת שדות בלבד.

#### בדיקות

+130 בדיקות (320 → 450): `test/content/hebrew-letters/` — provider 21 חדשות; data 27, pair 45, similarity-tts 26 שהועברו מ-find-letter עם התוכן (עם `helpers.ts` שמשחזר את ה-API הישן מעל ה-Provider); `selection` +4, `axis-selector` +4, `game-settings` +3. `bun run check`: 0/0; `tsc -p tsconfig.app.json`: 0 שגיאות.

#### תיעוד

`docs/content-provider.md` — §2.2 (פונקציות חדשות), §2.6 (props חדשים), §7 (ה-Provider המשותף).

---

## 2026-11-19 10:30 — מודול Content: ContentProvider רב-צירי (שלב 2 בתכנית הפלטפורמה)

#### למה

ה-`ContentProvider` של הלוטו ידע ציר בחירה אחד (`selectedItemIds`), וחי רק בלוטו. find-letter צריך בחירה משני צירים (אותיות × ניקוד) עם סינון צירופים, ומשחקים נוספים אמורים לצרוך את אותם Providers (מודל Bitsboard). לפי `docs/platform-plan.md` §5 החוזה עובר לקיט ומורחב ל-multi-axis.

#### מה נוסף — `src/content/` (ייצוא additive מ-`src/index.ts`)

| קובץ | תוכן |
|------|------|
| `types.ts` | `ContentItem`, `CardContent`, `CardStyleOptions`, `SelectionAxis` (+ `itemComponent` אופציונלי), `ProviderSelection`, `ContentProvider<TSettings, TItem>`, `AnyContentProvider`, `isContentProvider` |
| `selection.ts` | פונקציות טהורות: toggle / select-all / clear / sanitize; `validateSelection → Result<…, SelectionError>`; `parseSelection` (ArkType) |
| `deck.ts` | `selectAxisItems`, `cartesianCombinations` (עם `allowEmpty` וסינון `isValid`), `generateCartesianDeck`, `combinationKey` |
| `registry.ts` | `createContentRegistry()` (factory; `get → Result`, `getOrThrow`), `resolveGameContent(registry, { gameId, providerIds, defaultProviderId })` |
| `legacy-adapter.ts` | `legacyToMultiAxis` (§5.5), `isLegacyContentProvider`, המרת בחירה הלוך-חזור |
| `AxisSelector.svelte` | מסך בחירה גנרי (§5.6): fieldset לכל ציר, "בחר הכל"/"נקה", checkbox לכל פריט; מחרוזות מהצרכן; design tokens |

נוסף גם ייצוא של `runGameSettingsMigrations` ו-`GameSchemaEntry` — משחק ששומר הגדרות ב-localStorage משלו יכול להריץ את המיגרציות הרשומות שלו דרך מנוע הקיט.

#### החלטות

- **Registry בקיט כ-factory, לא singleton** — כל משחק deploy נפרד; כל משחק יוצר instance ומצהיר אילו Providers הוא צורך (`GameContentDeclaration`). פירוט: `docs/content-provider.md` §5.
- **הבחירה מחוץ ל-settings** — `ProviderSelection` נפרד; `settingsComponent` עורך רק הגדרות שאינן בחירה.
- **`generateCardContent` מקבל `ContentItem`** (כמו ב-providerization-plan §2.1), לא את `item.value`.
- **`allowEmpty`**: ציר ריק עם `allowEmpty` לא משתתף במכפלה; ציר חובה ריק → deck ריק.
- **`AxisSelector` ב-`src/content/`** ולא ב-`src/ui/` (התיקייה בעבודה של סוכן אחר).
- **`vite.config.ts`**: בזמן vitest ה-resolve של svelte הוא `browser` — נדרש ל-`mount()` של קומפוננטה ב-jsdom. כל הבדיקות הקיימות עוברות גם כך.

#### בדיקות

`test/content/` — 94 בדיקות חדשות (selection 20, deck 13, registry 28, legacy-adapter 26, AxisSelector 7). סה"כ בקיט: 303 עוברות (בסיס 209). `bun run check`: 0 שגיאות, 0 אזהרות.

#### תיעוד

`docs/content-provider.md` — מדריך כתיבה וצריכה של Provider. צרכן ראשון: `apps/lotto-game`.

---

## 2026-05-17 14:55 — Migration System — רפקטור 3 שכבות Schema

### סיכום הרפקטור (5 phases, 5 commits)

#### למה

ה-state המקורי סבל מ-3 בעיות:
1. **`gameSettings` חי בתוך `config`** — migration ל-config יכפה migration גם על game settings
2. **`_configSchemaVersion` רק ב-localStorage**, לא ב-profile — פרופילים ישנים חסרי גרסה
3. **שם `config` גנרי מדי** — בפועל הוא הגדרות המחזק בלבד
4. **אין schema-version per-game** — המשחקים לא יכולים לאמת/לנגר את ה-settings שלהם

#### מה השתנה

**3 שכבות migration נפרדות:**

| שכבה | Const | Value | Migration |
|------|-------|--------|-----------|
| State wrapper | `STATE_SCHEMA_VERSION` | `2` | v1→v2 (rename + move) |
| BoosterConfig | `BOOSTER_CONFIG_SCHEMA_VERSION` | `1` | passthrough (v1=latest) |
| Per-game | register per-game | `1` (find-letter) | passthrough (no migrations yet) |

**שינויי שמות:**

| ישן (v1) | חדש (v2) |
|----------|----------|
| `profile.config` | `profile.boosterConfig` |
| `profile.config.gameSettings` | `profile.gameSettings[id] = { schemaVersion, data }` |
| `state.dirtyConfig` | `state.dirtyBoosterConfig` |
| `profile.config._configSchemaVersion` | `profile.boosterConfig.schemaVersion` |
| `CONFIG_SCHEMA_VERSION` | `BOOSTER_CONFIG_SCHEMA_VERSION` |
| `ConfigSchema/Config` | `BoosterConfigSchema/BoosterConfig` |
| `saveActiveProfileConfig` | `saveActiveProfileBoosterConfig` |
| `markDirtyConfig` | `markDirtyBoosterConfig` |
| `getDefaultConfig` | `getDefaultBoosterConfig` |

**Migration אוטומטי:**
- `loadFromStorage` קורא ל-`runStateMigrations` → מריץ booster + per-game migrations
- כשמשתמש ישן פותח את האפליקציה — ה-state ב-localStorage עובר migration אוטומטי ל-v2

**API חיצוני שלא השתנה:**
- `getGameSettings(gameId)`, `updateGameSettings(gameId, data)`, `subscribeGameSettings(gameId, cb)` — אותן חתימות. `find-letter-game` לא נגעו בו.
- Breaking change מינורי: `updateGameSettings` מחזיר `Result<BoosterConfig, ...>` במקום `Result<Config, ...>` — callers שבודקים רק `result.success` לא נפגעו.

**קבצים חדשים:**
- `src/lib/config/migrations.ts` — 3 migration engines + registry
- `test/migrations.spec.ts` — 24 unit tests
- `test/state-migration.spec.ts` — integration test (fixture)
- `test/state-migration.live.spec.ts` — live baseline test (it.skip ב-CI)
- `test/fixtures/profiles-state/v01.json` — fixture baseline v1
- `test/fixtures/profiles-state/v01.expected.json` — fixture expected v2

#### מה לא השתנה

- אפליקציות אחרות לא עודכנו (non-goal)
- `find-letter-game` — check עובר, code לא נגעו
- BoosterConfig schema: v1=latest, אין migrations עדיין
- Per-game: אין migrations עדיין (find-letter schema v1 = ראשוני)

## 2026-05-17 14:55 — Phase 5: Cleanup + Walkthrough + Verification

### Audit results

**greps ירוקים:**
- `grep -r "_configSchemaVersion" src/` — רק ב-migrations.ts (שם הוא **חייב** להיות, קורא מה-old config)
- `grep -r "config.gameSettings" src/` — רק בהערות ב-migrations.ts
- `grep -rn "profile.config|.config:" src/lib/config/` — רק ב-migrations.ts
- `grep -rn "state.dirtyConfig|.dirtyConfig" src/` — רק ב-migrations.ts

**JSON shape audit (bun -e):**
- Live baseline: `schemaVersion: 2`, `boosterConfig` קיים, `config` לא קיים, `gameSettings` עם wrapper, `dirtyBoosterConfig: null` ✅

**verifier-phase אחרי Phase 4:** 0 bugs, בטוח להמשיך ✅

---

## 2026-05-17 14:46 — Phase 4: חיבור migrations ל-profile-manager + config-manager

### מה בוצע?

**Phase הקריטי — חיבור שלוש שכבות ה-migration ל-runtime.**

**1. `src/lib/config/default-config.ts`**

- `getDefaultConfig` → `getDefaultBoosterConfig` (alias נשמר לתאימות)
- הוסף `schemaVersion: BOOSTER_CONFIG_SCHEMA_VERSION`
- מחק `gameSettings: {}` (הוצא לרמת profile)
- טיפוס: `Config` → `BoosterConfig`

**2. `src/lib/config/profile-manager.ts`**

- `SCHEMA_VERSION` → `STATE_SCHEMA_VERSION` (מיובא מ-schemas)
- `loadFromStorage`: migration chain מלא — state → boosterConfig → per-game
- `normalizeState`: `boosterConfig` במקום `config`, `dirtyBoosterConfig` במקום `dirtyConfig`
- `buildProfile`, `cloneProfile`: תומכים ב-`boosterConfig` + `gameSettings` (אופציונלי)
- `saveActiveProfileConfig` → `saveActiveProfileBoosterConfig` (alias נשמר)
- `markDirtyConfig` → `markDirtyBoosterConfig`, `clearDirtyConfig` → `clearDirtyBoosterConfig` (aliases)
- חדש: `getActiveProfileGameSettings(gameId)`, `setActiveProfileGameSettings(gameId, wrapped)`
- `createProfile`, `updateProfile`: קבלת `boosterConfig` ו-`config` (alias)
- `exportProfiles`: schemaVersion = `STATE_SCHEMA_VERSION` (2)
- `importProfiles`: validation נגד הגרסה החדשה

**3. `src/lib/config/config-manager.ts`**

- מחק קריאה ל-`_configSchemaVersion` (131-133) — מוחלף ב-`schemaVersion`
- מחק כתיבת `_configSchemaVersion` (160) — `saveConfigToStorage` שומר את `appConfig` ישירות
- `getGameSettings`: קורא ל-`getActiveProfileGameSettings(gameId)?.data`
- `updateGameSettings`: `setActiveProfileGameSettings` + `notifyConfigListeners`
- `subscribeGameSettings`: מאזין ל-`addProfilesListener` (profile changes) במקום `addConfigListener`
- טיפוסים: `Config` → `BoosterConfig` בכל מקום
- `syncActiveProfileSnapshot` → `saveActiveProfileBoosterConfig`

**4. `src/lib/config/index.ts` + `src/index.ts`**

- `registerGameSchema` מ-migrations חשוף ב-index
- `BOOSTER_CONFIG_SCHEMA_VERSION`, `STATE_SCHEMA_VERSION` חשופים

**5. `src/ui/components/SettingsForm.svelte`**

- `dirtyConfig` → `dirtyBoosterConfig` (5 מקומות)
- `clearDirtyConfig` → `clearDirtyBoosterConfig`, `markDirtyConfig` → `markDirtyBoosterConfig`
- `profile.config` → `profile.boosterConfig` (2 מקומות)

**6. טסטים מעודכנים**

- `game-settings.spec.ts`: `getAllConfig().gameSettings` → `getGameSettings()`, `result.value.gameSettings` → `getGameSettings()`
- `profile-manager.spec.ts`: `updated.config` → `updated.boosterConfig`

#### Breaking change מתועד

`Result<Config, ...>` ב-`updateGameSettings` הפך ל-`Result<BoosterConfig, ...>`. `find-letter-game/settings.svelte.ts` לא נפגע כי הוא בודק רק `result.success`, לא את ה-value.

## 2026-05-17 14:37 — Phase 3: Fixtures + Integration Tests למיגרציות state

### מה בוצע?

**`test/fixtures/profiles-state/v01.expected.json`** — fixture של target shape (v2):
- `boosterConfig` במקום `config` (עם `schemaVersion: 1`)
- `gameSettings` ברמת profile, כל entry עטוף ב-`{ schemaVersion: 1, data: {...} }`
- `dirtyBoosterConfig: null` במקום `dirtyConfig`
- `schemaVersion: 2`

**`test/state-migration.spec.ts`** — integration test מקצה לקצה:
- `v01 → migrated == v01.expected`: טוען fixture v01, מריץ `runStateMigrations`, משווה deep-equal לtarget.
- `does not mutate input`: מאמת שה-input לא השתנה.

**`test/state-migration.live.spec.ts`** — live snapshot test:
- `it.skip` אוטומטי אם הקובץ `docs/private-docs/live-snapshots/profiles-state-baseline.json` לא קיים.
- ב-CI: יידולג. מקומית (כאשר הקובץ קיים): עובר — ריצה מאשרת שה-migration עובד על baseline אמיתי.

## 2026-05-17 14:35 — Phase 2: Migration Engines — 3 שכבות state/boosterConfig/per-game

### מה בוצע?

**`src/lib/config/migrations.ts` — קובץ חדש.**

**1. State migration (v1 → v2)**

- `migrateStateToV2`: לכל profile — `config` → `boosterConfig`, `gameSettings` יוצא עטוף ב-`{ schemaVersion: 1, data }`, `_configSchemaVersion` → `boosterConfig.schemaVersion` (fallback 1), `_configSchemaVersion` נמחק.
- `state.dirtyConfig` → `state.dirtyBoosterConfig`.
- `runStateMigrations(input)` — clones input, לולאת `while (version < STATE_LATEST)`.

**2. BoosterConfig migration**

- `runBoosterConfigMigrations(input)` — passthrough כי v1=LATEST. Registry ריק, מוכן להרחבה עתידית.

**3. Per-game migration**

- `registerGameSchema(gameId, { currentVersion, migrate })` — registry לכל משחק.
- `runGameSettingsMigrations(gameId, wrapped)` — passthrough אם לא רשום, migration loop אם כן.
- `_clearGameSchemaRegistryForTesting()` — TEST-ONLY.

#### החלטות ארכיטקטורה

- **cloneForMigration**: מנע mutation של ה-input. משתמש ב-`structuredClone` (polyfill JSON.parse).
- **getSafeVersion**: קלט לא-מספרי מחזיר fallback=1, מונע NaN/Infinity loops.
- **State migration כוללת dirtyConfig**: הדפוס זהה לprofile — rename + ניקוי `_configSchemaVersion`.

## 2026-05-17 14:31 — Phase 1: Schemas + Types — BoosterConfig + Profile עם gameSettings ברמת root

### מה בוצע?

**חלק מ-Migration System refactor (3 שכבות: State, BoosterConfig, Per-game).**

**1. שינויי שמות ב-`src/schemas.ts`**

- `ConfigSchemaV1` → `BoosterConfigSchemaV1` (+ הוסף שדה `schemaVersion: "number"`)
- `ConfigSchema` → `BoosterConfigSchema`
- `Config` (type) → `BoosterConfig`
- `CONFIG_SCHEMA_VERSION` → `BOOSTER_CONFIG_SCHEMA_VERSION`
- `CONFIG_SCHEMA_REGISTRY` → `BOOSTER_CONFIG_SCHEMA_REGISTRY`
- הוסר `gameSettings?` מתוך `BoosterConfigSchemaV1` (עבר לרמת Profile)

**2. תוספות חדשות ב-`src/schemas.ts`**

- `GameSettingsEntrySchema = type({ schemaVersion: "number", data: "unknown" })` — wrapper לכל הגדרות-משחק
- `STATE_SCHEMA_VERSION = 2 as const` — גרסת ה-wrapper החדשה
- `ProfileSchema` עודכן: `config` → `boosterConfig`, + `"gameSettings?": type({ "[string]": GameSettingsEntrySchema })`
- `ProfilesStateSchema`: `dirtyConfig` → `dirtyBoosterConfig`

**3. `src/types.ts`**

- הוסף `export type { BoosterConfig, GameSettingsEntry }`
- נשמר `Config` כ-alias ל-`BoosterConfig` (תאימות לאחור — יוסר ב-Phase 4)
- עדכון `VideoDialogProps`, `VideoConfig`, `AppConfig`, `ConfigOverrides` לשימוש ב-`BoosterConfig`

**4. `test/schemas.spec.ts`**

- עדכון כל ה-fixtures ו-imports לשמות החדשים
- הוסף טסטים: `STATE_SCHEMA_VERSION`, `dirtyBoosterConfig`, `gameSettings` ברמת Profile

#### החלטות ארכיטקטורה

- **שמירת alias `Config = BoosterConfig`**: Phase 1 לא נוגע ב-config-manager/profile-manager. ה-alias מונע errors ב-30+ קבצים שעדיין משתמשים ב-`Config`. Phase 4 יסיים את ה-rename.
- **`schemaVersion` ב-BoosterConfigSchemaV1**: שדה לגיטימי ב-schema (לא prefix underscore), מאפשר migration עתידי.

## 2026-05-17 — חשיפת `configManager` כ-namespace (additive)

הוספת שורה אחת ל-`src/index.ts`:
`export * as configManager from "./lib/config/config-manager"`

מאפשר לצרכנים לייבא `configManager.getGameSettings()` וכו' במקום named imports בודדים.
ה-flat exports הקיימים (`export * from "./lib/config"`) נשמרים ל-tree-shaking — שינוי additive בלבד.

## 2026-05-17 — קומיט 19: Pack B — בידול צבעים

### מה בוצע?

**`wordys.css`** — הפרדת 3 צבעים חמים ל-היררכיה ברורה:
- `brand-secondary`: `#facc15` → `#fbbf24` (amber-400 — גוון שונה מ-yellow)
- `brand-secondary-hover`: `#eab308` → `#f59e0b` (amber-500)
- `feedback-warning`: `#f97316` → `#b45309` (amber-700 כהה — לא מתחרה עם brand-primary כתום)
- `feedback-warning-bg`: `#fed7aa` → `#fef3c7` (amber-100)

**`read-faster.css`** — brand-secondary מכחול-טורקיז לכתום-אדמדם:
- `brand-secondary`: `oklch(.75 .12 190)` → `oklch(.7 .15 50)` (ניגוד מקסימלי ל-primary כחול)
- `brand-secondary-hover`: `oklch(.65 .14 190)` → `oklch(.6 .17 50)`

**הערה**: 27.3 (portal Card border) — דולג כי Card elevated כבר יש לו `border border-border-subtle/50` מקוד קיים.

## 2026-05-17 — קומיט 18: Pack A — ניגודיות וגבולות בthemes

### מה בוצע?

**`HeaderBar.svelte`** — הוספת `class="lbk-header-bar"` על ה-`<header>` כדי לאפשר scoped CSS overrides לפי theme.

**`slate.css`** — בלוק חדש `[data-theme='slate'] header.lbk-header-bar` עם override של token-ים:
- Surfaces: שקוף-לבן-על-כהה (`rgba(255,255,255,0.08/0.12)`)
- Text: לבן מלא / עם שקיפות
- Feedback bgs: tinted-transparent
- Borders: white-tinted
- תוצאה: Button, IconButton, ScoreBadge בתוך ה-HeaderBar הכהה מקבלים ניגודיות נכונה אוטומטית

**`wordys.css`** — תיקון `shadow-elevated`:
- לפני: `0 12px 32px rgba(34, 197, 94, 0.3)` (ירוק — glitch effect)
- אחרי: `0 8px 22px rgba(234, 88, 12, 0.2)` (כתום עדין — תואם ה-theme)

**הערה**: Pack A.2 (גבול ל-Card elevated ב-minimal) — כבר קיים מקומיט קודם (`border border-border-subtle/50`). דולג.

## 2026-05-17 00:23

### Card variants חדשים — framed + ribbon

#### מה בוצע?

**`Card.svelte`** — הרחבת Variant type + prop חדש:

- `variant='framed'`: `border-4 border-accent-frame rounded-lg` — מסגרת עבה (כתומה ב-find-letter, שקופה בשאר)
- `variant='ribbon'`: `overflow-hidden relative` + `<span class="card-ribbon-bar">` pseudo-bar 4px בתחתית
- prop `ribbonColor?: string` — מעביר `--ribbon-color` כ-CSS custom property
- `data-card-variant` attribute לbrowser testing
- `<style>` scoped עם `.card-ribbon-bar`: position:absolute bottom:0, background: `var(--ribbon-color, var(--theme-brand-secondary))`

**2 טסטים חדשים** + showcase framed/ribbon demo

## 2026-05-17 00:22

### שדרוג themes לפי השוואה למשחקים אמיתיים — surface-header token

#### מה בוצע?

**1. `tokens.css`** — 3 tokens חדשים ב-@theme:

- `--color-surface-header: var(--theme-surface-header)` — utility `bg-surface-header`
- `--color-text-on-header: var(--theme-text-on-header)` — utility `text-text-on-header`
- `--color-accent-frame: var(--theme-accent-frame)` — utility `border-accent-frame`

**2. `HeaderBar.svelte`** — `bg-surface-header text-text-on-header` (במקום `bg-surface-elevated`)

**3. כל ה-themes** — tokens חדשים (ברירת מחדל: header=elevated, text=primary, accent-frame=transparent):

- `default/kids/minimal/find-letter/wordys/read-faster/portal`: surface-header=elevated, text-on-header=primary
- `slate`: surface-header: `#1e293b` (slate-800), text-on-header: `#ffffff` — header כהה!
- `find-letter`: accent-frame: `#ff6a3d`

**4. `slate.css`** — surface-base: `#fef9c3`, surface-sunken: `#fef3c7` (קרם-צהוב)

**5. `read-faster.css`** — radius-sm:2px, radius-md:4px, radius-lg:8px, shadow-card:none

**6. `portal.css`** — shadow-elevated גדול יותר: `0 32px 90px rgba(15,23,42,.16)`

#### החלטות ארכיטקטורה

- **אופציה א (token)**: surface-header token נבחר על פני :has selector — מאפשר בעתיד גם themes כהים אחרים בלי CSS מיוחד
- **slate surface-base**: שונה מ-gray לcream כדי להתאים למשחק המקורי (כרטיסי מיון צהובים)

## 2026-05-17 00:21

### הוספת fonts — Rubik + Frank Ruhl Libre

#### מה בוצע?

- `package.json`: `@fontsource/rubik@5.2.8` + `@fontsource/frank-ruhl-libre@5.2.8`
- `styles.css`: @imports של כל weights לפני theme imports

#### החלטות ארכיטקטורה

- weights נבחרו לפי שימוש בthemes: regular (400), medium (500), bold (700/800/900)
- ה-fonts כעת נטענים מה-bundle, לא מ-CDN — עובד offline ו-Cloudflare Pages

## 2026-05-17 00:20

### prop color="secondary" ל-Button + IconButton

#### מה בוצע?

**1. `Button.svelte`** — prop `color?: 'primary' | 'secondary'` (default: 'primary')

- `variant='primary' color='secondary'`: `bg-brand-secondary hover:bg-brand-secondary-hover`
- `variant='ghost' color='secondary'`: `text-brand-secondary`
- `variant='secondary'` / `'danger'`: color prop מתעלם
- `$derived.by` לחישוב reactive, `data-color` attribute לטסטים

**2. `IconButton.svelte`** — אותו pattern

- `variant='solid'`: מוסיף `shadow-elevated` (theme-aware glow)
- `variant='solid' color='secondary'`: `bg-brand-secondary`

**3. 2 טסטים חדשים** + showcase "Color secondary" section

#### החלטות ארכיטקטורה

- **`$derived.by`**: לוגיקה multi-branch — מחזיר ערך ולא פונקציה, reactive עם tracking נכון

## 2026-05-17 00:10

### 5 themes נוספים מבוססי עיצוב משחקים קיימים

#### מה בוצע?

**5 קבצי CSS חדשים ב-`src/ui/theme/themes/`**:

- `find-letter.css` — navy #1e3a8a + כתום #f97316, Heebo, rounding 6/12/20px
- `wordys.css` — כתום-זהב #ea580c + yellow, Rubik, רדיוסים גדולים 12/20/32px, font-weight-bold 800
- `slate.css` — slate-900 + ירוק נאון #4ade80, system-ui, minimal shadows
- `read-faster.css` — oklch כחול-טורקיז + Frank Ruhl Libre/Rubik, 4/8/12px radius
- `portal.css` — navy #0f172a + rose-700, Heebo, קרם #f7f2e8, font-size-xl 3rem

**`src/styles.css`** — הוספת 5 @imports לפני tokens.css

#### החלטות ארכיטקטורה

- כל theme מכיל את **כל** ה-tokens לפי הרשימה המלאה מ-default/kids/minimal — ללא fallback שבור
- oklch ב-read-faster: browser support מלא בכרומיום/ספארי/פיירפוקס מודרניים

## 2026-05-17 00:06

### Shell components — HeaderBar, GameShell, StartScreen

#### מה בוצע?

**1. `src/ui/shell/HeaderBar.svelte`**

- `<header role="banner">` עם 3 slots: leftActions, centerInfo, rightActions
- `data-variant` לdefault/compact
- bg-surface-elevated, border-b, shadow-card

**2. `src/ui/shell/GameShell.svelte`**

- flex column, min-height: 100dvh
- header/footer shrink-0, `<main>` flex-1 overflow-hidden
- background: base/sunken

**3. `src/ui/shell/StartScreen.svelte`**

- מסך ממורכז עם title, subtitle, Button primary size=lg
- heroIllustration + secondaryActions slots אופציונליים

**4. 3 browser tests** ל-HeaderBar (TDD)

**5. exports** ב-src/index.ts

## 2026-05-17 00:05

### CooldownOverlay primitive + cooldown-math — TDD

#### מה בוצע?

**1. `src/ui/primitives/cooldown-math.ts`** — pure function

- `cooldownProgress(now, untilTs, durationMs)` → 0..1
- מגבלות: durationMs=0 → 1, חורג → clamp ל-[0,1]
- 5 טסטים (vitest node, TDD red→green)

**2. `src/ui/primitives/CooldownOverlay.svelte`**

- overlay `fixed inset-0` עם `bg-surface-overlay`
- טבעת SVG עם stroke-dashoffset ל-countdown אנימציה (קיבלנו מ-find-letter-game)
- `$effect` + `setInterval` 100ms לעדכון `now`
- `onComplete` callback כשנגמר
- משתמש ב-theme tokens (לא צבעים hardcoded)

**3. 3 browser tests** ב-kit-test-screen

**4. exports** ב-src/index.ts: CooldownOverlay + cooldownProgress

## 2026-05-17 00:04

### SegmentedControl + ScoreBadge + Card — TDD

#### מה בוצע?

**1. `src/ui/primitives/SegmentedControl.svelte`**

- `role="radiogroup"` + כפתורים עם `role="radio"` + `aria-checked`
- keyboard: ← → ↑ ↓ Home/End
- Generics TypeScript: `generics="T extends string"` עם $bindable value
- ביסוס על lotto SegmentedControl עם העברה ל-tokens

**2. `src/ui/primitives/ScoreBadge.svelte`**

- 3 variants: default/success/warning עם theme feedback colors
- `data-variant` attribute לבדיקה
- תמיכה ב-icon snippet ו-label optional

**3. `src/ui/primitives/Card.svelte`**

- 3 variants: elevated/flat/outlined
- 4 padding sizes, interactive mode
- כשיש `onclick` — מתרגם ל-`<button>`, אחרת `<div>`

**4. 9 browser tests** (3 לכל קומפוננטה)

#### החלטות ארכיטקטורה

- **Generics ב-Svelte 5**: `<script lang="ts" generics="T extends string">` מאפשר type safety לvalues
- **role="radio" vs button**: לSC, כל אפשרות מקבלת role=radio עם aria-checked, role=radiogroup על ה-container

## 2026-05-17 00:03

### Button + IconButton primitives — TDD

#### מה בוצע?

**1. `src/ui/primitives/Button.svelte`**

- 4 variants: primary/secondary/ghost/danger עם Tailwind theme colors
- 3 sizes: sm/md/lg עם min-height לנגישות מגע
- `rounded-pill`, `focus-visible:shadow-focus`, `disabled` מוחלט עם pointer-events-none
- `data-variant` attribute לבדיקה ב-tests

**2. `src/ui/primitives/IconButton.svelte`**

- 3 variants: solid/subtle/ghost
- 3 sizes: sm/md/lg — ממדים שונים בהתאם ל-showLabel
- `sizeClass` כ-`$derived` (reactive ל-showLabel)
- `aria-label` חובה לנגישות

**3. `apps/kit-test-screen/src/lib/primitives/Button.svelte.test.ts`** — 5 browser tests

**4. `apps/kit-test-screen/src/lib/primitives/IconButton.svelte.test.ts`** — 4 browser tests

**5. `packages/learn-booster-kit/package.json`** — תיקון exports

- `"./ui/*": "./src/ui/*.svelte"` → `"./ui/*": "./src/ui/*"` כדי שTypeScript יפתור `learn-booster-kit/ui/primitives/Button.svelte` נכון

#### החלטות ארכיטקטורה

- **$derived לsizeClass**: מכיוון ש-`showLabel` הוא prop reactive, חישוב `sizeClass` חייב להיות ב-`$derived` ולא בקבוע
- **createRawSnippet בטסטים**: ב-vitest-browser-svelte v2 עם Svelte 5, snippets מועברות דרך `createRawSnippet` ולא כ-plain functions

## 2026-05-17 00:02

### Icons primitives — 5 אייקוני Lucide-style

#### מה בוצע?

**5 קבצי Svelte ב-`src/ui/primitives/icons/`**: SpeakerIcon, RefreshIcon, SettingsIcon, CheckIcon, XIcon

- SVG paths בסגנון Lucide עם props: `size` ו-`class`
- `aria-hidden="true"` לנגישות (נגיש דרך `aria-label` של הצרכן)
- `export` ב-`src/index.ts`

#### החלטות ארכיטקטורה

- **ללא תלות חיצונית**: SVG paths ידניים מ-Lucide — אין צורך ב-`lucide-svelte` כחבילה
- **`currentColor`**: הצבע מגיע מ-CSS context, לא hardcoded

## 2026-05-17 00:01

### Animation helpers — useShake ו-usePop עם TDD

שני hooks שמאפשרים trigger-based animations בקומפוננטות Svelte 5 ללא ניהול ידני של setTimeout.

#### מה בוצע?

**1. `src/ui/animations/use-shake.svelte.ts`** — useShake hook

- מחזיר `{ active, trigger() }` — `active` הופך true ל-durationMs (ברירת מחדל: 500ms) ואז false
- `queueMicrotask` מאפס את האנימציה גם ב-retriggering (אפקט reflow)

**2. `src/ui/animations/use-pop.svelte.ts`** — usePop hook

- זהה ל-useShake, ברירת מחדל durationMs=600

**3. `test/ui/animations/use-shake.spec.ts`** — 4 טסטים

- starts inactive, becomes active after microtask, returns to inactive after durationMs, re-triggering resets timer

**4. `test/ui/animations/use-pop.spec.ts`** — 4 טסטים

- כולל בדיקת ברירת המחדל 600ms

**5. `src/index.ts`** — export של useShake ו-usePop

#### החלטות ארכיטקטורה

- **`.svelte.ts` extension**: הכרחי ל-$state מחוץ לקומפוננטה — ה-Svelte plugin מזהה ומחדיר runes
- **queueMicrotask לא fake**: vi.useFakeTimers() לא משפיע על queueMicrotask, לכן הטסטים משתמשים ב-`await Promise.resolve()` לflush

## 2026-05-17 00:00

### הוספת theme system — tokens, 3 ערכות נושא, animations

תשתית עיצוב משותפת לפלטפורמה: CSS custom properties סמנטיות ו-Tailwind 4 `@theme` block לתמיכה ב-runtime theme switching.

#### מה בוצע?

**1. `src/ui/theme/themes/default.css`** — ערכת "Trust" (ברירת מחדל תחת `:root`)

- כל 24 ה-tokens: surfaces, brand, text, feedback, radius, shadows, typography

**2. `src/ui/theme/themes/kids.css`** — ערכת ילדים

- צבעים עזים (violet/amber), עיגולים גדולים (radius-md=16px), פונט Varela Round

**3. `src/ui/theme/themes/minimal.css`** — ערכה מינימלית

- שחור-לבן, עיגולים קטנים (radius-md=4px), ללא צל, IBM Plex Sans Hebrew

**4. `src/ui/theme/tokens.css`** — `@theme` block

- מגדיר mapping: `--color-brand-primary: var(--theme-brand-primary)` וכו'
- Tailwind 4 מייצר `bg-brand-primary`, `text-feedback-error`, `rounded-md`, `shadow-card`, `font-display` וכו'

**5. `src/ui/theme/animations.css`** — 3 keyframes + utility classes

- `lbk-anim-shake`, `lbk-anim-pop`, `lbk-anim-fade-in` עם תחילית `lbk-` למניעת התנגשות

**6. `src/styles.css`** — entry point

- @import של כל קבצי ה-theme לפי הסדר הנכון (default קודם, אחר כך overrides)

#### החלטות ארכיטקטורה

- **CSS variables ב-@theme**: Tailwind 4 עם `var(--theme-*)` ב-@theme מאפשר runtime theme switching דרך `data-theme` attribute — הtheme משתנה ב-JS ו-CSS נפתר אוטומטית
- **תחילית `lbk-`**: כל class names של הקיט מקבלות תחילית למניעת conflicts עם אפליקציות צרכניות

#### מעקפים ופתרונות

- אין — CSS only, אין build issues

## 2026-05-16 16:40

### `neverthrow` כסטנדרט פלטפורמה ל-Result + `updateGameSettings` מחזיר Result

יישום ראשון של עקרון התכנות הפונקציונלי שהוסכם ב-`docs/functional-programming.md`: שגיאות נצפות ב-types-level דרך `Result<T, E>`, לא ב-`try/catch`. הקיט מאמץ את **`neverthrow`** כסטנדרט הפלטפורמה ומייצא אותה מחדש, כך שמשחקים לא צריכים להתקין אותה בעצמם.

#### מה בוצע?

**1. `neverthrow@^8.2.0` נוסף כ-dependency ב-`packages/learn-booster-kit/package.json`**

**2. `src/lib/result.ts` (חדש)** — re-export של neverthrow + `ValidationError`

- `export { ok, err, okAsync, errAsync, Result, ResultAsync, Ok, Err, fromThrowable, fromPromise, fromSafePromise, fromAsyncThrowable, safeTry } from "neverthrow"`
- `export interface ValidationError { kind: "validation"; summary: string }` — שגיאה משותפת לכל הפלטפורמה
- בלי טסטים (neverthrow כבר נבדק טוב ע"י המתחזקים)

**3. `updateGameSettings` — מעבר ל-Result**

- חתימה: `Promise<Config>` (זורק) → `Promise<Result<Config, ValidationError>>`
- במקום `throw new Error(...)` → `return err<ValidationError>({ kind: 'validation', summary })`
- בסוף → `return ok(appConfig)`
- 3 טסטים חדשים ב-`test/game-settings.spec.ts` — `isOk()`/`isErr()` narrowing + `.match()` בסגנון FP

**4. `src/index.ts` — חשיפת ה-API**

- `export * from "./lib/result"` — כל ה-API של neverthrow + `ValidationError`
- צרכנים מייבאים מ-`learn-booster-kit`, לא מ-`neverthrow` ישירות

#### החלטות ארכיטקטורה

- **`neverthrow` ולא native discriminated union**: לאחר דיון, נבחר `neverthrow` כסטנדרט פלטפורמה. הסיבות:
  - **סטנדרט תעשייתי** — סוכני AI ותורמים עתידיים מזהים את ה-API מיד (`.isOk()`, `.match()`, `.andThen()`)
  - **עקביות עם voice-acp** — אם הוא משתמש ב-`neverthrow`, learn-games-project לא צריך mental model שני
  - **`ResultAsync` ל-chaining async** — pattern עתידי כשנגיע ל-flows מסובכים
  - **`eslint-plugin-neverthrow`** — אפשר להוסיף בעתיד להכרחת טיפול ב-results
- **Cost מוערך כסביר**: ~12KB bundle, learning curve מתון, class-based serialization לא רלוונטי לקיט שלנו.
- **Re-export דרך הקיט (אופציה א)**: משחקים לא מתקינים `neverthrow` בעצמם — הקיט מספק. אם משחק צריך משהו שלא מיוצא, הוא יכול להתקין `neverthrow` לבד.
- **`ValidationError` משותף ב-`result.ts` ולא בכל מודול**: כל הפלטפורמה משתמשת באותו shape של שגיאת validation. ספציפיים יכולים להרחיב עם discriminated union (למשל `kind: 'storage' | 'network'` בעתיד).
- **read-faster לא הוגר עדיין**: יש לו native implementation ב-`apps/read-faster/src/lib/utils/result.ts`. ההגירה אופציונאלית — אם נגיע לעבוד שם, נגר. נכון לעכשיו הוא legacy ב-FP terms.

#### תוצאה

- בדיקות: 162 → 165 passed (16 קבצי spec, 3 חדשים ב-`game-settings.spec.ts`)
- `bun run --filter learn-booster-kit check`: 0 errors / 0 warnings
- צרכני `updateGameSettings`: עדיין אפס (ה-API נוצר ב-`d7abe95`) — אין breaking change בפועל

---

## 2026-05-16 03:50

### `gameSettings` — תמיכה בהגדרות-משחק בפרופיל + תיקון 3 טסטים שבורים

הרחבת מערכת הפרופילים כך שפרופיל ייתפוס גם הגדרות ספציפיות-למשחק (לא רק הגדרות-קיט כמו `booster` ו-`video`). זוהי תשתית לחיבור `SettingsStore` של כל משחק למערכת הפרופילים — תוכנית הצעד הבא בפלטפורמיזציה.

#### מה בוצע?

**1. הרחבת `ConfigSchemaV1` — שדה `gameSettings`**

- הוספת `"gameSettings?": type({ "[string]": "unknown" })` ב-`schemas.ts`
- שדה אופציונאלי (`?`) → תאימות לאחור: פרופילים ישנים שנשמרו לפני התוספת לא יישברו ב-validation
- ערך-ברירת-מחדל ריק (`gameSettings: {}`) ב-`default-config.ts`
- הקיט לא מאמת את התוכן (`unknown`). כל משחק אחראי על schema של עצמו

**2. API חדש ב-`config-manager.ts`**

| פונקציה | חתימה | תיאור |
|---------|--------|--------|
| `getGameSettings<T>` | `(gameId: string) => T \| undefined` | קריאה מ-`appConfig.gameSettings[gameId]` |
| `updateGameSettings<T>` | `(gameId: string, settings: T) => Promise<Config>` | **החלפה מלאה** (לא deep-merge) של הגדרות-משחק. שאר המשחקים נשמרים |
| `subscribeGameSettings<T>` | `(gameId: string, cb) => () => void` | רישום לשינויים. callback ראשון נקרא עם הערך הנוכחי |

**3. תיקון 3 טסטים שבורים**

- `profile-manager.ts:cloneProfile` — לא מציב יותר `tags: undefined` ו-`color: undefined` שהיו נדחים ב-ArkType validation. רק שדות שמוגדרים בפועל נכללים → export/import עם פרופילים partial עובד.
- `get-app-list.spec.ts` — ה-mock objects שולחים את כל 5 השדות של `AppListItemSchema` (`icon/label/package/version/versionCode`), ולא רק `packageName, label` שגוי.

**4. `_resetProfilesStateForTesting`**

- הוספת פונקציה (test-only, `_` prefix) שמאפסת module-level state ב-`profile-manager` (`state`, `isInitialized`, `listeners`)
- בלי זה, test הבא רואה את הפרופיל מה-test הקודם ונכשל (ה-state הוא singleton ב-module)

**5. 17 טסטים חדשים ב-`test/game-settings.spec.ts`**

- `getGameSettings`: `undefined`, set/get, generic type
- `updateGameSettings`: שמירה, אי-דריסה בין משחקים, החלפה מלאה (לא merge), persistence
- `subscribeGameSettings`: initial value, change, no-emit לשינויי משחקים אחרים, unsubscribe
- integration: ההגדרות נשמרות בפרופיל ולא במפתח `localStorage` נפרד

#### החלטות ארכיטקטורה

- **`gameSettings` ב-Config (לא API נפרד)**: שמרנו את ההגדרות-משחק כחלק מ-`Config` כדי שיתסנכרנו אוטומטית עם הפרופיל הפעיל (`saveActiveProfileConfig`). החלפת פרופיל = החלפת **כל** ההגדרות (kit + game) יחד. זה ה-mental model הנכון של "פרופיל = הגדרות מלאות לתלמיד".

- **החלפה מלאה ולא deep-merge**: ה-`updateGameSettings` עוקף את ה-`deepMerge` של `updateConfig`. הסיבה: אם משחק משנה את ה-schema שלו (מסיר שדה ישן), `deepMerge` ישאיר את השדה הישן. החלפה מלאה תפעיל את ה-schema-migration של המשחק כפי שהמשחק עצמו מצפה.

- **`unknown` ולא generic-typed schema**: הקיט לא יודע על שום משחק ספציפי, אז הוא לא יכול לאמת את התוכן. כל משחק מאמת אצלו (ArkType / Zod / וכו'). ה-cost של "אובדן typing" מבוטל ע"י ה-generic `<T>` של ה-helpers.

#### תוצאה

- בדיקות: 148 → 162 passed (16 קבצי spec, 17 חדשים עוברים)
- `bun run --filter learn-booster-kit check`: 0/0
- ה-API מוכן לשלב הבא — חילוץ `BaseSettingsStore` שישתמש ב-`getGameSettings`/`updateGameSettings`/`subscribeGameSettings`

---

## 2026-05-16 02:30

### תיקון type-safety של הקיט — global window + import של schema types

תיקון 12 שגיאות `svelte-check` שצצו כשמשחק (find-letter-game) הריץ check על קבצי הקיט בהקשר tsconfig מחמיר (`strict` + `isolatedModules` + `verbatimModuleSyntax`). הקיט עצמו עבר check כי ה-tsconfig שלו פחות מחמיר, אבל הצרכנים שלו לא.

#### מה בוצע?

**1. `types.ts` — import + export של schema types**

- היה: `export type { Config, VideoItem, ... } from "./schemas"` — מייצא, אבל לא יוצר binding מקומי
- `types.ts` עצמו השתמש ב-`Config` ו-`VideoItem` ב-`VideoDialogProps`, `VideoConfig`, `AppConfig`, `ConfigOverrides`, `VideoList` → 5 שגיאות "Cannot find name"
- תיקון: `import type { ... } from "./schemas"` + `export type { ... }` בנפרד

**2. `types.ts` — `declare global` ל-Window**

- הוספת `declare global { interface Window { ... } }` עם:
  - `config?: unknown` — legacy gingim config שה-`config-manager` קורא לזיהוי `OldConfig`
  - `GingimBoosterTools?` — debug hooks שה-`booster-service` רושם לחלון
- ההצהרה ב-`types.ts` ולא ב-`vite-env.d.ts` כי `types.ts` מיובא ע"י כל צרכן (דרך re-exports מ-`index.ts`), ואילו `vite-env.d.ts` הוא ambient-only שלא בהכרח נכלל ב-tsconfig של הצרכן

**3. `booster-service.ts` — type annotation ל-options**

- היה: `(options) => this.rewardWatchdog.watchStateUntilReturn(options)` — `implicitly any`
- תיקון: `(options?: WatchStateWatchOptions) => ...` + `import type { WatchStateWatchOptions } from './watchdog/reward-watchdog'`

**4. `types.ts` — `getRemainingSeconds: () => number | null`**

- ההצהרה בקיט הייתה `() => number`, אבל המימוש ב-`reward-watchdog.ts` מחזיר `number | null`. תוקן ל-`number | null`.

#### החלטות ארכיטקטורה

- **`declare global` ב-`types.ts` ולא ב-`global.d.ts` נפרד**: צרכני הקיט (8 משחקים) לא תמיד כוללים את ה-`*.d.ts` של הקיט ב-tsconfig שלהם. `types.ts` הוא מודול שמיובא בכל מקום (דרך `index.ts`), ולכן ה-`declare global` שבו חל אוטומטית. שיטה זו מועדפת בקיטים שמשרתים צרכנים עם tsconfig שונים.

- **לא תוקנו שגיאות `FullyKiosk` באותו קומיט**: המשחקים `passcode`, `sort-cards`, `train-addition`, `jigsaw-v2` עדיין מקבלים 5-7 שגיאות מ-`fully-kiosk-js` — methods חסרים (`getBooleanSetting`, `getFileList`, `getStringRawSetting`, `readFile`) ו-`Subsequent property declarations must have the same type`. אלו בעיות בחבילה אחרת ובאקראיים פנימיים, לא קשור לקיט. ייפתר בקומיט נפרד אם נחליט.

#### תוצאה

| משחק | לפני | אחרי |
|------|------|------|
| `learn-booster-kit` (עצמו) | 0/0 | 0/0 |
| `find-letter-game` | 12 errors | 0 errors, 10 warnings |
| `lotto-game` | 0 errors | 0 errors |
| `wordys-game` | 0 errors | 0 errors |
| `kit-test-screen` | 0 errors | 0 errors |
| `passcode/sort-cards/train-addition/jigsaw-v2` | 6-7 errors | 6-7 errors (לא תוקן — `FullyKiosk`) |

---

## 2026-03-18 16:30

### הטמעת ArkType — runtime validation לכל נקודות כניסת הנתונים

הוספת ספריית ArkType 2.x כשכבת validation runtime לכל הנתונים החיצוניים שנכנסים למערכת: localStorage, BroadcastChannel, import.meta.env, Fully Kiosk API, וקלט משתמש מהטופס.

#### מה בוצע?

**1. תשתית schemas מרכזית**

- נוצר `src/schemas.ts` — קובץ schemas מרכזי עם כל הטיפוסים: `ConfigSchemaV1`, `ProfileSchema`, `ProfilesStateSchema`, `ProfilesExportPayloadSchema`, `OldConfigSchema`, `FullyItemSchema`, `AppListItemSchema`, `VideoItemSchema`
- כל הטיפוסים המתאימים ב-`src/types.ts` הוחלפו ב-re-exports מ-schemas (מקור אמת אחד)
- הותקן `arktype@2.2.0` כ-dependency

**2. גרסאות סכמת Config (Schema Versioning)**

- `ConfigSchemaV1` — הגרסה הנוכחית
- `CONFIG_SCHEMA_VERSION`, `CONFIG_SCHEMA_REGISTRY` — מאפשרים migration עתידי בין גרסאות
- `_configSchemaVersion` נשמר ב-localStorage עם כל שמירה
- טעינה מ-localStorage בוחרת schema מה-registry לפי גרסה

**3. Validation בטעינה מ-localStorage**

- `loadConfigFromStorage()` — `ConfigSchema.partial()` עם version-aware loading
- `loadFromStorage()` בprofiles — `ProfilesStateSchema` + fallback ל-`normalizeState()`
- `loadOverlaySettings()` — `OverlayTimerSettingsSchema` עם constraints מספריים
- `importProfiles()` — `ProfilesExportPayloadSchema` + שינוי signature ל-`unknown`

**4. Validation בשמירה (form inputs)**

- `updateConfig()` — `ConfigSchema` מאמת config מלא לפני שמירה, זורק שגיאה אם לא תקין
- `SettingsForm.svelte` כבר עוטף ב-try-catch → מציג שגיאה למשתמש

**5. Validation ל-BroadcastChannel**

- `listenForCommands()` — `TimerCommandSchema` מאמת פקודות נכנסות
- `overlay-settings` — `OverlayTimerSettingsSchema` מחליף `validate()` ידני

**6. ריכוז משתני סביבה**

- נוצר `src/lib/config/env.ts` — ArkType validation לכל `VITE_*` vars
- עודכן `src/vite-env.d.ts` עם `ImportMetaEnv` interface
- כל 5 הקבצים הצורכים עודכנו לייבא מ-`env.ts` במקום `import.meta.env` ישירות
- אזהרות מפורשות למשתנים קריטיים חסרים
- `getFilesFromGDrive()` — early return אם API key חסר (מונע קריאות רשת מיותרות)

**7. OldConfig migration**

- `OldConfigSchema` + `migrateOldConfig()` ב-`config-manager.ts`
- `initializeConfig()` בודק `window.config` ומבצע migration אם מזהה פורמט ישן

**8. Fully Kiosk API validation**

- `getFileList()` — `FullyItemSchema.array()` על JSON.parse result
- `getAppsList()` + `getExampleAppList()` — `AppListItemSchema.array()` על API responses

**9. בדיקות (42 tests)**

- `test/schemas.spec.ts` — בדיקות per-version לכל schema
- כולל: ConfigSchemaV1, CONFIG_SCHEMA_REGISTRY, ProfileSchema, ProfilesStateSchema, ProfilesExportPayloadSchema, OldConfigSchema, OverlayTimerSettingsSchema, TimerCommandSchema, FullyItemSchema, AppListItemSchema

#### החלטות ארכיטקטורה

- **Schema-first לנתונים חיצוניים, interfaces לטיפוסי runtime**: טיפוסים שמכילים פונקציות, Svelte stores, DOM elements (כמו `VideoController`, `TimerController`) נשארו כ-interfaces ב-`types.ts` — ArkType לא מאמת פונקציות
- **קובץ schemas מרכזי vs. ליד כל type**: נבחר קובץ מרכזי `src/schemas.ts` כי הטיפוסים מתייחסים זה לזה (`Profile` מכיל `Config`, `ProfilesState` מכיל `Profile`)
- **Validation ב-`updateConfig()` ולא בטופס**: נקודת חנק אחת שמגנה על כל הצרכנים (טופס, קוד חיצוני, אוטומציה)
- **`normalizeState()` נשמרת**: ArkType הוא שכבה ראשונה; `normalizeState` מטפלת ב-corrupted/partial data כ-best-effort fallback
- **`FullyItem` — schema בלי re-export**: הטיפוס מגיע מ-`fully-kiosk-js`, ה-schema משמש רק ל-runtime validation

#### מעקפים ופתרונות

- **`ConfigSchema.partial()` בטעינה**: localStorage שומר partial overrides (לא config מלא). `partial()` הופך כל שדה ל-optional, ו-`deepMerge` עם `defaultConfig` ממלא חסרים
- **clamp נשמר ב-`saveOverlaySettings()`**: ArkType דוחה ערכים מחוץ לתחום (לא מעגן אותם). ה-clamp הידני נשאר בצד השמירה כדי לוודא שערכים תמיד בתחום
- **`_configSchemaVersion` optional**: נתונים ישנים ב-localStorage אין להם שדה זה — ברירת מחדל 1 לתאימות לאחור

# יומן פיתוח — apps/main

## 2026-12-23 14:55 IST — דף חיבור למורה

`/pair` פותח קישור שיצר המורה, מציג את שם התלמיד ומחבר אחרי לחיצה. האסימון נמצא אחרי `#`, ולכן אינו נשלח בבקשת הדף, והוא מוסר מהכתובת אחרי החיבור. החיבור משותף למשחקים באותה כתובת. במכשיר שכבר מחובר נדרש ניתוק מפורש.

## 2026-12-21 13:26 IST — הפרדת בקשות המשחק מפרטי ההתחברות

המתווך ב־`game-proxy.ts` מעביר רק כותרות שהמשחקים צריכים. עוגיות, הרשאות, כתובת הדף המפנה וכותרות פרטיות נשארות בפורטל. תגובת משחק אינה יכולה לקבוע עוגיות בפורטל, לנקות את אחסונו או להרחיב את תחום עובד השירות באמצעות כותרת. נתיבי המורה והלמידה מחוץ לניתוב המשחקים.

עברו `bun run test:proxy`, בדיקת הטיפוסים והבנייה המקומית. לא בוצעה פריסה.

## 2026-12-03 20:02 IST — יעדי preview נפרדים לאינטגרציה

לאחר פריסת הייצור, aliases הראשיים של lg-* משמשים אותו ולכן אינם עוד יעד לפריסת שינוי ניסיוני. getGameUpstream מנתב רק את integration.learn-games.pages.dev ואת integration.learn-games.tzlev.ovh ל-integration.lg-*.pages.dev. יעדי הייצור, שימור הנתיב/השאילתה, כותרות Origin והפניות נשמרים. אין יעד שרירותי לפי כותרת לקוח; hosts דומים שאינם ברשימה אינם בוחרים preview.

13 בדיקות proxy ו-check הפורטל עברו, כולל שני hosts האינטגרציה, ששת המשחקים, יעדי הייצור ושמות דומים. זהו חלק מפריסת כותרת לוח באינטגרציה בלבד; main ופריסת הייצור אינם מתקדמים.

## 2026-12-03 12:53 IST — מחזק לוח תקשורת ובדיקת הטמעה

נוספה נקודת הקצה /api/embed-check בפורטל בלבד, עם סיווג anonymous של כותרות והפניות, deadline של5 שניות וללא proxy לתוכן.30 בדיקות API,11 proxy, check ובניית פורטל עברו; ארבעת סיווגי ה-API עברו בשני origins. Google429 מתועד, GitHub מספק בדיקת blocked אמיתית. הדומיין integration.learn-games.tzlev.ovh הוא alias אינטגרציה שכבר נוסף בידי ההורה, ללא שינוי DNS מהמשימה. אין פריסה לייצור. פרטי הקיט, פרוטוקול ready וכשל בקרי הטאבים ב-Fully מתועדים ביומן השורש וב-docs/embed-protocol.md; מסלול חזרה חיובי עדיין ממתין לקבלה.

## 2026-12-02 22:08 +0200 — צילומי הפעילויות בבאקט המשותף

בהמשך לאישור העיצוב והמיזוג של אבי ולהבהרה "תמונות בבאקט, לא בריפו", שמונת צילומי המשחק הועלו ל־`tzlev-static`, תחת `apps/learn-games/portal/screenshots/`. כל כתובת כוללת חלק מ־SHA-256 בשם הקובץ, כדי לעדכן צילום בעתיד בלי להחליף תוכן שמור במטמון.

- `GamePreview.svelte` משתמש בכתובות `https://static.tzlev.ovh/apps/learn-games/portal/screenshots/…`; שמונת קובצי JPEG הוסרו מעץ המקור. כל שמונה האובייקטים אומתו ב־API וב־CDN: HTTP 200, סוג `image/jpeg`, בתים ו־SHA-256 זהים למקור. אין שינוי בתוכן הצילום, במידות, בפריסה או בקישורי הפעילויות.
- check, 11 בדיקות proxy ובנייה עברו; תשע אזהרות קיט קיימות נשארו. Svelte MCP נקי מבעיות ומהצעות. קובץ env של main הועתק כ־0600 ואומת כמוחרג מ־Git; ערכים לא הודפסו.
- ריצת העלאה ראשונה נעצרה ב־401 לפני כתיבה. הרשאת OAuth חודשה ב־`cf auth whoami`; הריצה החוזרת עברה. לא שונו הגדרות הבאקט, CORS או הרשאות.
- רשומות ההמחשה וה־JPEG המקומי להלן הן היסטוריית preview, לפני ההכרעה על הבאקט. הן אינן מתארות את האחסון הנוכחי.

### פריסת אינטגרציה ואימות לאחר ההעברה

המצב המתוקן שולב מקומית ב־squash בענף `platform/games-integration`, בלי קומיטי התמונות הקודמים בהיסטוריה שלו. אין שכתוב של ענף ה־preview שכבר נדחף. נפרס רק [פורטל האינטגרציה](https://integration.learn-games.pages.dev/), מזהה `199ef58c`. פורטל הייצור החזיר אותה חתימת HTML לפני ואחרי; לא שונו `dev`/`main` או פריסות המשחקים.

ב־Chrome פרטי עברו 13 תבחינים: 24 תגובות תמונה משלושת גדלי המסך הגיעו מה־CDN והתאימו ל־SHA-256 המקורי; שמונה תמונות נפתחו בכל גודל, ללא מקור JPEG מקומי. אין גלילה אופקית; ארבע פעולות התחלה מלאות בטאבלט וראשונה בטלפון; גובה הפעולות לפחות 70px. לחיצות אמיתיות על ששת המשחקים הפנימיים השאירו טאב אחד ושני החיצוניים נפתחו בטאב חדש. אין שגיאות דף בפורטל. זו אינה טענת בדיקת Fully נוספת.

צפיתי בפועל בצילומי טאבלט, טלפון ועמוד מלא. כל ארבעת צילומי הקבלה, כולל 1024×768, זהים בבתים לצילומי ה־preview שכבר אורכבו ב־Drive; הועברו רק כתובות האחסון, בלי שינוי חזותי. קישורי הארכיון נשארים בטבלת הצילומים ברשומה הקודמת; `portal-unslop-cdn/drive-evidence.json` מתעד את התאמת הבתים לארכיון. אין צורך בעותק ארכיון כפול.

ראיות: `portal-unslop-cdn/source-manifest.json`, `bucket-verification.json`, `validation-summary.log`, `svelte-autofix.json`, `live-qa.json`, `visual-audit.json` ו־`sites-after.json` בתיקיית המשימה. שער הייצור נשאר סגור.


## 2026-12-02 21:54 +0200 — צילומי משחק אמיתיים בכרטיסי הפעילויות

לפי המשוב של אבי, ההמחשות הסטטיות הוחלפו בצילום מייצג מתוך כל אחד משמונת המשחקים. הפריסה, הכותרות, פעולות ההתחלה, סדר המשחקים וקישורי הניווט נשמרו. העבודה ממשיכה בענף `design/activities-unslop`, מבסיס `f03e57a`; אין מיזוג או החלפת פורטל האינטגרציה/הייצור.

### מה בוצע?

- `GamePreview.svelte` מציג תמונת משחק ביחס 4:3, בשלמותה, עם גודל מוגדר למניעת קפיצת פריסה. התמונות דקורטיביות ליד שם המשחק והסברו, ואינן מוסיפות בקרות פוקוס.
- `src/lib/assets/screenshots/` מכיל שמונה JPEG מקוריים מצילום Playwright של המשחקים ב־1024×768, באיכות 84. כל התמונות יחד 362,713 בתים (כ־354KiB). הן מוגשות עם הפורטל; אין iframe או טעינה חיה של משחק לצורך הכרטיס.
- נבחר מצב משחק פעיל: Wordys עם תמונת תפוח ומקלדת; read-faster בתרגול קריאה; כרטיס למיון; רכבת עם שני קרונות; מקשי סיסמה; לוטו אותיות; פאזל 3×3 עם תמונת עזר; לוח זיהוי אותיות. הצילומים נצפו בפועל. אין שינוי/הזרקה למראה המשחקים.
- ששת המשחקים הפנימיים צולמו מהאינטגרציה; read-faster והפאזל מהכתובות החיצוניות שאליהן הכרטיסים מפנים. נעשה שימוש בהקשר דפדפן פרטי וריק לכל משחק, ללא נתוני משתמש קיימים וללא שינוי שירותי ייצור.
- הוסרו ארבעת נכסי ההמחשה הישנים, `game-preview.css` ומחרוזות ההמחשה שאינן בשימוש. לא שונו קוד המשחקים, dependencies, lock, מסך הטיימר או יתר רכיבי הפריסה.

### אימות ותצוגה

check ובנייה עברו, עם תשע אזהרות קיט קיימות; 11 proxy עברו. רכיב התצוגה נקי ב־Svelte MCP. בלייב נבדקו 1097×685, 1024×768 ו־390×844: כל שמונת הצילומים נטענו ונפתחו, אין גלילה אופקית, ארבע פעולות התחלה מלאות נראות בטאבלט וראשונה בטלפון. כל הפעולות נשארות בגובה 70px לפחות. נלחצו ששת המשחקים באותו טאב ושני החיצוניים בטאב חדש. זו בדיקת Chrome פרטי, ללא טענת Fully נוספת.

[תצוגת הענף המעודכנת](https://activities-unslop.learn-games.pages.dev/) היא preview בלבד, `9c2240f7`. חתימות HTML של פורטל הייצור ושל פורטל האינטגרציה נשארו זהות. ממתין לביקורת על הצילומים; שער 3 נשאר סגור.

מקורות, צעדי צילום, מועדים ו־SHA-256 לכל תמונה: `portal-unslop-screenshots/screenshots-manifest.json` בתיקיית המשימה. `live-qa.json`, `mcp-final.json`, `validation-summary.log` מתעדים את האימות. המתנה ל־networkidle בצילום המשופר הראשון פגה עקב פעילות רשת מתמשכת; ההרנס הוחלף להמתנה למסמך, לרכיבי המשחק ולגופנים, בלי שינוי מוצר. ריצת R2 עברה וההיסטוריה נשמרה. הצילומים סטטיים ויש לרענן אותם כאשר מראה המשחק משתנה.


### צילומי התוצאה

- [טאבלט](https://drive.google.com/file/d/1EXd1L56zXsqUorA3VPrNSRdD6VMwYRYx/view?usp=drivesdk) — SHA-256 `d83de47427253921f72225d4d027377d794ac3fcbd27a31f34219d024caa57c9`
- [טלפון](https://drive.google.com/file/d/1hXzw7CMRxVBBu-jZ9ATTV8xtEySIGmsh/view?usp=drivesdk) — SHA-256 `0dc6d8d23215399d8eafa7e2fb97a1a51de8e943e0367c0064d07090d63f0e95`
- [כל שמונת המשחקים](https://drive.google.com/file/d/1drC2JOTpeqmCAnVrEDszSdh4m-aOR0jQ/view?usp=drivesdk) — SHA-256 `88aee375019fdad2b1f5490c25572054249cbae316d1841ad030544752ecc328`


## 2026-12-02 21:37 +0200 — הצעת עיצוב לרשימת הפעילויות, בענף נפרד

### מה בוצע?

באישור אבי "בצע בענף ואני אראה", הוכנה הצעת עיצוב עובדת ב־`design/activities-unslop`, מבסיס `70a07cb`. זו הצעה לביקורת, בלי מיזוג לאינטגרציה ובלי החלפת פורטל האינטגרציה או הייצור.

- `+page.svelte`: כותרת קצרה ורשת ארבע פעילויות בטאבלט; אזור צוות נפתח שומר את שמונת נתיבי המקור ואת חמשת קישורי הפיתוח.
- `_components/GameCard.svelte`: כותרת, תיאור קצר ופעולת "מתחילים" בגובה 70px לפחות. `_components/GamePreview.svelte` ו־`game-preview.css`: המחשות סטטיות של הפעילויות, ללא בקרות משחק מדומות. התפוח והרכבת משתמשים בנכסי המוצר, והדוגמאות האחרות מוצגות ב־HTML/CSS/SVG.
- `language.ts`: מלל עברי קצר וכל אותיות/מילות ההמחשה; אין מחרוזות עברית קשיחות ברכיבים.
- נשמרו שמונת המשחקים, סדרם, תחומיהם וכל 13 כתובות הפתיחה והפיתוח. ששת `/games/*` נשארים באותו טאב; שני משחקים חיצוניים וחמש גרסאות פיתוח נשארים בטאב חדש.
- `app.html` מסמן עברית ו־RTL גם בשורש. Heebo ‏400/500 מוגש מקומית, עם רישיון SIL OFL. הרקע והגופן של ההצעה תחומים ל־`activities-shell`; רקע body הקודם נשמר כדי לא לשנות את מסך הטיימר.
- מקור ההנחיות לעיצוב: [unslop של Damir Sokolovsky (@heydamir)](https://github.com/heydamir/unslop), ברישיון [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). היישום הותאם לבחירת פעילויות בעברית וליעדי מגע גדולים של התלמידים.

### אימות ותצוגה

- `bun run check` עבר ללא שגיאות, עם תשע אזהרות קיט קיימות; 11 בדיקות proxy ובנייה עברו. ארבעת רכיבי Svelte נקיים ב־MCP. לא שונו dependencies או lock.
- חמישה גדלי מסך נבדקו: 1097×685, 1024×768, 1280×800, 390×844 ו־844×390. אין גלילה אופקית; כל התמונות נטענו. בטאבלט נראים ארבעה כפתורי התחלה מלאים בלי גלילה, לעומת אפס בבסיס; בטלפון הראשון נראה בלי גלילה. גובה העמוד בטאבלט 2445→1139px ובטלפון 4694→3300px. נבדקו מיקוד מקלדת ופתיחת אזור הצוות.
- בדפדפן Chrome נפרד: לחיצות אמיתיות על ששת המשחקים הפנימיים שמרו טאב אחד; read-faster והפאזל פתחו טאב חדש. זו אינה טענת בדיקת Fully נוספת.
- [תצוגת הענף](https://activities-unslop.learn-games.pages.dev/) — פריסת preview בלבד, מזהה סופי `481e73ad`. חתימות HTML של [הייצור](https://learn-games.pages.dev/) ושל [האינטגרציה הקיימת](https://integration.learn-games.pages.dev/) זהות לפני ואחרי.
- ראיות: `portal-unslop/visual-qa.json`, `live-qa.json`, `final-preview.json`, `validation-summary-final.log`, `mcp-final.json` תחת תיקיית המשימה. ריצת התצוגה האחרונה זהה בבתים בצילומי טאבלט וטלפון, אחרי תחימת הרקע והגופן לעמוד הפעילויות.

### מעקפים ופתרונות

- בדיקת overflow הראשונית השוותה `scrollWidth === innerWidth`; פס הגלילה תפס 15px ולכן ההשוואה החזירה כשל שגוי. המדידה תוקנה ל־`scrollWidth <= clientWidth` בלי שינוי מוצר; המקור ההיסטורי נשמר.
- הפורמט הורץ מתוך app כדי לפתור את תוספי Prettier המקומיים, אחרי ניסיון מהשורש שלא מצא תוסף Svelte. אין שינוי lock בריפו.
- `apple.jpg` הוא תוכן JPEG אמיתי שמוגש בשם `apple.png` ב־CDN הקיים; נשמר בבתים זהים, בשם התואם לסוגו. ההוספה ל־Git מפורשת למרות כלל `*.jpg` הגלובלי; לא נערך `.gitignore`.
- שער אישור העיצוב פתוח למשתמש. לא בוצעו מיזוג, פריסת ייצור, שינוי משחקים, Vercel או מכשירי ReDroid.


### צילומי הביקורת

כל הצילומים נשמרו ב־Drive ואומתו לפי גודל ו־MD5; הקטלוג המלא ו־SHA-256 ב־`portal-unslop/drive-evidence.json`.

| תצוגה | צילום | SHA-256 |
|---|---|---|
| לפני — טאבלט | [פתיחה](https://drive.google.com/file/d/19G9b7SXZF_DZWTO_xNAD0ix_LqpQ9NLN/view?usp=drivesdk) | `944d0bfb0c8451e04476272724dd57b9e49235a7301ab8dffed6df04e5dcc7c5` |
| אחרי — טאבלט | [פתיחה](https://drive.google.com/file/d/170NWlxB4O2H33g5TV7YM_C4lGE_k2e2j/view?usp=drivesdk) | `b6a6f704b864f51d2ad2cca3eb307c71eb5414b904fb4989de4eb06d9e48874f` |
| אחרי — טלפון | [פתיחה](https://drive.google.com/file/d/143FwciCNpDcZauiUJxq7pC6DT1F8TvOW/view?usp=drivesdk) | `aaecb709aed546f531557b3590aa84c29ee1d829dfcfbeefa124507e4dbfb653` |
| אחרי — כל שמונת המשחקים | [פתיחה](https://drive.google.com/file/d/1vyvkQPjysQAKagi8IMODdDXlQAvGaUTU/view?usp=drivesdk) | `fc202fea6b701e87aa327716ab48ff7afa13ec3b1489af39543e016ed2cde079` |

## 2026-12-02 — משחקי אינטגרציה באותו טאב

ב־`src/routes/+page.svelte`, בקישורים שה־href שלהם מתחיל ב־`/games/`, מושמטים כעת המאפיינים `target` ו־`rel` וגם הודעת הקורא "נפתח בלשונית חדשה". שאר הכתובות נשארו עם `_blank`, `noreferrer` וההודעה הקיימת. `language.ts` לא שונה כי המחרוזת עדיין נדרשת לקישורים חיצוניים. נוספה זהות `game.id` ללולאה כדי לסגור ממצא MCP קיים; בלוק CSS זהה בבתים, ללא שינוי בעיצוב, בטקסט הגלוי או בכתובות. בסיס `2ee675e37080d02c0816990759ceb8f9ac28d797`.

check עבר ללא שגיאות (9 אזהרות קיט קיימות), 11 בדיקות proxy עברו והבנייה עברה. Svelte MCP נקי מבעיות ומהצעות. קובץ main.env המורשה הועתק במצב 0600 ואומת כ־gitignored; המפתח לא הודפס. נפרס רק פרויקט learn-games בענף preview בשם integration: `2afa1437`, ללא פריסת ייצור. חתימת קוד העמוד בפריסה ובמדידה: `df8486a46c6a3f8e3f13c7b8e5a8df795ff4b151157d470c77fcd6c133331c7e`.

### Fully — ריצת קבלה בנגיעות Android

`native-qa-r2.json` הוא מקור הקבלה: לחיצות `adb input tap` על מרכזי הקישורים בפורטל ובקרי המשחק, bridge אמיתי, ללא overrides של מסך. רק `10.90.90.9` נבדק. כל ששת המשחקים נפתחו באותו טאב אינדקס 0, והמספר נשאר 1. בסיום נשאר פורטל האינטגרציה בלבד. נצפו בפועל כל 13 תמונות R2.

| משחק | אותו טאב | מספר טאבים | כפתור הבית מחזיר לפורטל | צילום |
|---|---|---|---|---|
| תרגול סיסמה | כן | 1 | לא — חוזר לפתיחת המשחק | [צילום](https://drive.google.com/file/d/1wlwIEn_e4K4pNmo0kIZ0LcZxDrMqmBAG/view?usp=drivesdk) |
| איפה האות | כן | 1 | לא — אין כפתור במסך שנבדק | [צילום](https://drive.google.com/file/d/1K18kf0zvKTpx1EPk8syLFIcT-mKXrK1N/view?usp=drivesdk) |
| לוטו | כן | 1 | לא — אין כפתור במסך שנבדק | [צילום](https://drive.google.com/file/d/1C9fKESk7ekYSw6O0bRX-XqYeNo11SOUM/view?usp=drivesdk) |
| מיון כרטיסים | כן | 1 | לא — חוזר לפתיחת המשחק | [צילום](https://drive.google.com/file/d/1vedK8rTr07XOIx4kS8as2avDkl9M18GD/view?usp=drivesdk) |
| רכבת החיבור | כן | 1 | לא — חוזר לפתיחת המשחק | [צילום](https://drive.google.com/file/d/1BETvoi4HRfNjnpPag2b2XWHIQ_89P8xw/view?usp=drivesdk) |
| Wordys | כן | 1 | לא — אין כפתור במסך שנבדק | [צילום](https://drive.google.com/file/d/1hyVkM5iL9iDqecEoA8Opsl_bMpcIfyxW/view?usp=drivesdk) |

**מניין API:** `getDeviceInfo` משמיט `currentPageUrlList` כאשר יש טאב אחד, ומחזיר `currentPageUrl`/`currentTabIndex`; `getTabList` מאמת מניין 1. זה נבדק לכל משחק ב־`tabs-rest-supplement.json`. בבדיקת הקישור החיצוני read-faster נוצר טאב נוסף; אז `currentPageUrlList` הופיע עם שתי כתובות. הטאב שנוצר נסגר, והמניין חזר ל־1. אין שדה רשימה ריק שמשמעותו אפס טאבים.

**פער ניווט קיים, מחוץ לתיקון הפורטל:** ב־passcode/sort-cards/train-addition כפתור "חזרה לתפריט" מבצע goto ל־`${base}/` ולכן נשאר בפתיחת המשחק, באותו טאב. נלחץ בפועל; באחרונים נבדק אחרי כניסה ל־game. ב־find-letter נבדקו הפתיחה והלוח, בלוטו הלוח, וב־Wordys הפתיחה ובחירת המדפים — אין בהם כפתור בית. לא נטענת בדיקת בית במסכי Wordys שלא נפתחו. קוד המשחקים לא שונה. כדי לקבל חזרה אחידה לפורטל נדרשת החלטת המשך נפרדת על ניווט/כפתור יציאה במצב LG; אין שינוי עיצוב נוסף במשימה זו.

**היסטוריה חזותית:** R1 השתמש בלחיצות CDP; ספירות הטאבים תואמות ל־R2, אך צילומי ADB נראו חיוורים. בדיקת WebView הראתה תוכן בצבעים תקינים; לאחר הלכידה גם צילום Android חזר לצבעים תקינים, בלי שינוי מקור או הגדרות. R2 בנגיעות Android ותמונותיו הם המקור החזותי הסופי. ההיסטוריה והאבחון נשמרו, ללא ייחוס סיבתי בלתי מוכח וללא טענת זהות פיקסלים כוללת.

חתימת HTML של פורטל הייצור `learn-games.pages.dev` זהה לפני ואחרי הפריסה. אין מיזוג ל־dev/main, אין פריסה ל־Vercel ואין מגע ב־10.90.90.18 או בחומת אש. שער 3 נשאר סגור.

### קטלוג צילומים — קבלה והיסטוריה

הצילומים הועלו כקבצים בודדים לתיקיית portal-same-tab תחת תיקיית המשימה ב־AgentsBackup, ואומתו מול bytes ו־MD5. נתיבים לוגיים ו־SHA-256 להלן. אין שינוי שיתוף. רישומים וטקסט מלא ב־`/home/user/projects/orchestrator-tasks/learn-games-integration-20261125/portal-same-tab/`.

| נתיב לוגי | Drive | SHA-256 |
|---|---|---|
| `portal-same-tab/diagnostic-after-foreground.png` | [צילום](https://drive.google.com/file/d/1WYpgLKrhpdvymFfD6kIWcZy5yXhy-PcY/view?usp=drivesdk) | `60675c9f306ad540cbee84a623bb2645b6a2fc2fd9ce064386c15e559a1f8f7d` |
| `portal-same-tab/diagnostic-after-native-tap.png` | [צילום](https://drive.google.com/file/d/1E4JeTAu-pjX__2zsRH8ADDN_JvkQAPxQ/view?usp=drivesdk) | `827a5088cdfb85fbb9d8394f0e0a5b234c78d84d44df55d43d4c90f2838e10f0` |
| `portal-same-tab/diagnostic-after-wake.png` | [צילום](https://drive.google.com/file/d/1tB4W1cc3oXYNfyFaDUb33V8ZmrjNG6qR/view?usp=drivesdk) | `60675c9f306ad540cbee84a623bb2645b6a2fc2fd9ce064386c15e559a1f8f7d` |
| `portal-same-tab/final-portal.png` | [צילום](https://drive.google.com/file/d/10TnmnkBRCXWenpWZLAbBQFRXNcIOLyld/view?usp=drivesdk) | `827a5088cdfb85fbb9d8394f0e0a5b234c78d84d44df55d43d4c90f2838e10f0` |
| `portal-same-tab/find-letter-home-controls.png` | [צילום](https://drive.google.com/file/d/1S02aJ9mGiU0roK01iCseVTry1bxdEx_U/view?usp=drivesdk) | `bdd1aacbec4965c63cdf8cc8b97a8ce2f03c81ca9d3a5435699b1ead93e72c7c` |
| `portal-same-tab/find-letter-opened.png` | [צילום](https://drive.google.com/file/d/1fcwGiWc8s_R79stss_fAlgDr6Sc77iPi/view?usp=drivesdk) | `c87e4b682d31455dee3579bfdbd03b1a6e91bd0d90ac16805ef90324bad69da9` |
| `portal-same-tab/lotto-home-controls.png` | [צילום](https://drive.google.com/file/d/12Sgs-v9Z9qx9pYUwhdJpt-JCtUBnxd1O/view?usp=drivesdk) | `d2023a10db60bd1020f00b9b8526f15f9fb7f9d1cccc0bd89c053524d91fc3c2` |
| `portal-same-tab/lotto-opened.png` | [צילום](https://drive.google.com/file/d/1s2G6-XyTKHIOfmF90pQLIfQnozojJ0zo/view?usp=drivesdk) | `d2023a10db60bd1020f00b9b8526f15f9fb7f9d1cccc0bd89c053524d91fc3c2` |
| `portal-same-tab/passcode-after-home.png` | [צילום](https://drive.google.com/file/d/1MxWAJfSNeKlSJVhp3cs-htOuSg8ui9tN/view?usp=drivesdk) | `ec1e2b765b318e5d075a3ceb4f52baf2311caf2a16b71589a279139e3bcf65d5` |
| `portal-same-tab/passcode-opened.png` | [צילום](https://drive.google.com/file/d/1bp9be_OjtU-OcboVxhvfbfTgtVCGDGlp/view?usp=drivesdk) | `03e7e38e135835d914565fc44a4dcccd900fb3b98d9122714d972c4c0c809b29` |
| `portal-same-tab/sort-cards-after-home.png` | [צילום](https://drive.google.com/file/d/14kE08IvWllp41IYgWqJPIggJVuynxCar/view?usp=drivesdk) | `f8bb019bdb900329c9ab8963c0661d8d63f49624fe9eb7e99d982e1378b4b584` |
| `portal-same-tab/sort-cards-opened.png` | [צילום](https://drive.google.com/file/d/1V7JpaUL50gW-Jy7UHky-_onFU-di24My/view?usp=drivesdk) | `f8bb019bdb900329c9ab8963c0661d8d63f49624fe9eb7e99d982e1378b4b584` |
| `portal-same-tab/train-addition-after-home.png` | [צילום](https://drive.google.com/file/d/1HejGJfcJSy7JsDTECJRpcEWHB-WieUmt/view?usp=drivesdk) | `c615ff4e7a7ffb817af764cd87ddec2ad6e9e7189aa4a3c164e851cb8d978dda` |
| `portal-same-tab/train-addition-opened.png` | [צילום](https://drive.google.com/file/d/1xWh82n7EE6MxNPiSU1RBwvLm1rm2cl-F/view?usp=drivesdk) | `f00d4e2f700f6dbea0600bd33d94a16d07d25e4cbfc1b097329a2a8594240fcf` |
| `portal-same-tab/wordys-home-controls.png` | [צילום](https://drive.google.com/file/d/1CZc_rw61hltA7GdBGO0pV6khnts-KQwf/view?usp=drivesdk) | `98ea8c0310d46e2c2002e97562e63639bb7bd1484c880de3f2aa7c5cb16469fe` |
| `portal-same-tab/wordys-opened.png` | [צילום](https://drive.google.com/file/d/1KIcRcj7F4SdKl5em2i34OxowIS8U5rhc/view?usp=drivesdk) | `02bed829958418094a3a7887f35dd64efbe72e059034fadf6178c3858008151f` |
| `portal-same-tab/diagnostic-native-same-frame.png` | [צילום](https://drive.google.com/file/d/158HAZoV4BXmi51Sx89Pm8SiQiLqDfivT/view?usp=drivesdk) | `fb23e89139269e4576499dff87ced1245740415c35eb4b71b6ea1010bdba5643` |
| `portal-same-tab/diagnostic-webview-render.png` | [צילום](https://drive.google.com/file/d/1CUHx9SQwrus9ik18Gweihcl6KJ4DPJH1/view?usp=drivesdk) | `c8ba7a8f9ea6637f2d9bfeaa1bb69e2355d5d2ca6b397d5f6c173c5c14ebc720` |
| `portal-same-tab/r2-final-portal.png` | [צילום](https://drive.google.com/file/d/1vLYRiPF8S72KgGc5Q1adEgTgSqFZDt6D/view?usp=drivesdk) | `fb23e89139269e4576499dff87ced1245740415c35eb4b71b6ea1010bdba5643` |
| `portal-same-tab/r2-find-letter-home-controls.png` | [צילום](https://drive.google.com/file/d/10nXu8WBZVfRlaefq96GFbP8N7COyy_V4/view?usp=drivesdk) | `de43992931b0c62dd0243c8269e362dd3801b3a39151ccc360be8acef5ff2f0e` |
| `portal-same-tab/r2-find-letter-opened.png` | [צילום](https://drive.google.com/file/d/1K18kf0zvKTpx1EPk8syLFIcT-mKXrK1N/view?usp=drivesdk) | `3731a8b445d2b223e8bca6e1b92149284264b244c71406683b7032c04ba20305` |
| `portal-same-tab/r2-lotto-home-controls.png` | [צילום](https://drive.google.com/file/d/1Wcu6UGJUn6pTIrQHjMF5T16J-OwKOa80/view?usp=drivesdk) | `0327b5a6245e4bf3eaa900aa2091218e1bc360f951c4f97a067fb7962904d03c` |
| `portal-same-tab/r2-lotto-opened.png` | [צילום](https://drive.google.com/file/d/1C9fKESk7ekYSw6O0bRX-XqYeNo11SOUM/view?usp=drivesdk) | `0327b5a6245e4bf3eaa900aa2091218e1bc360f951c4f97a067fb7962904d03c` |
| `portal-same-tab/r2-passcode-after-home.png` | [צילום](https://drive.google.com/file/d/1SvX0-5Kml-yoWCik6OzoQYh9sLaqZOGn/view?usp=drivesdk) | `52fe19bf0e8945a1bba50d1b40f8c5ac410dc5dd155813e63b3c0b655cb7f9af` |
| `portal-same-tab/r2-passcode-opened.png` | [צילום](https://drive.google.com/file/d/1wlwIEn_e4K4pNmo0kIZ0LcZxDrMqmBAG/view?usp=drivesdk) | `6ffb4894d486309aa45e46e0b912a95ac0765a8dd42aa5f9ca31bef8645d57d6` |
| `portal-same-tab/r2-sort-cards-after-home.png` | [צילום](https://drive.google.com/file/d/1lHpv9BBaHEeIAK9IWNimH_BwDFgKItj2/view?usp=drivesdk) | `bb1ad2ba56510d89f34df206d9a98f4ee6c2e7891014c658c9f44ccb08db9f59` |
| `portal-same-tab/r2-sort-cards-opened.png` | [צילום](https://drive.google.com/file/d/1vedK8rTr07XOIx4kS8as2avDkl9M18GD/view?usp=drivesdk) | `bb1ad2ba56510d89f34df206d9a98f4ee6c2e7891014c658c9f44ccb08db9f59` |
| `portal-same-tab/r2-train-addition-after-home.png` | [צילום](https://drive.google.com/file/d/1pDT_DNrVI6_1bE-K8HDwEBWpWKJmZoiA/view?usp=drivesdk) | `735d960116c1ee01797c190d094b5679f782dd235e79538e04ddef29604fc7f9` |
| `portal-same-tab/r2-train-addition-opened.png` | [צילום](https://drive.google.com/file/d/1BETvoi4HRfNjnpPag2b2XWHIQ_89P8xw/view?usp=drivesdk) | `4c76421117fbb112b5ef15594f8dcb49af7e5a660a553c560c9ff43fed55b859` |
| `portal-same-tab/r2-wordys-home-controls.png` | [צילום](https://drive.google.com/file/d/1HTc7C655dCOmtEH5s2Ewvjw9v60sHSgN/view?usp=drivesdk) | `2b0d5a5b209e87f00f4d3dc2982c5156e65d0631d778ae8151f36a475b713cc3` |
| `portal-same-tab/r2-wordys-opened.png` | [צילום](https://drive.google.com/file/d/1hyVkM5iL9iDqecEoA8Opsl_bMpcIfyxW/view?usp=drivesdk) | `346e7450ff30bd736a163c8b6bbecb7ac8bc64183fe87c7a41f0fe69690bf86c` |

## 2026-11-30 00:33 IST — קישור Wordys מפורטל האינטגרציה

אחרי מיזוג מקור186d410 ו־PASS עצמאי עם התאמת34נתיבי קומיט, href של Wordys מפנה ל־/games/wordys/. devHref ויתר קישורי הפורטל נשמרו. check,11 בדיקות proxy ובניית הפורטל עברו; הפריסה מוגבלת ל־learn-games/integration. קישור הייצור המקורי נשאר ברשימת בסיס ההשוואה, ואין פריסתmain, שינויDNS או העברת תוכן Wordys. בדיקה חיה של חלון המשחק תושלם לאחר הפריסה ותתועד בתוצרי S8/S9.

## 2026-11-29 22:59 IST — קישור מיון הכרטיסים מפורטל האינטגרציה

אחרי מיזוג S6 ל־`platform/games-integration`, קישור המשחק מפנה ל־`/games/sort-cards/`. לא נוסף `devHref`, שלא היה קיים למשחק; יתר הקישורים נשמרו. check של הפורטל,11 בדיקות proxy ובניית הפורטל עברו; הראיות נשמרו בתוצרי S6 לפני הקומיט ופריסת preview. הפריסה מאושרת רק ל־`learn-games/integration`, ללא שינוי בפרויקט המשחק הישן או בפורטל הייצור.

## 2026-11-29 21:07 IST — קישור find-letter מתוך פורטל האינטגרציה

אחרי שילוב המשחק בענף האינטגרציה, `href` של find-letter מפנה ל־`/games/find-letter/`. קישור `devHref` וכל יתר המשחקים נשמרו. check של הפורטל, 11 בדיקות proxy ובניית הפורטל עברו. פריסה תבוצע רק לענף preview בשם `integration` בפרויקט `learn-games`; אין פריסה לייצור או שינוי בפרויקט המשחק הישן. פרטי הפריסה והבדיקה החיה מתועדים בתוצרי S4 מחוץ לריפו.

## 2026-11-25 16:59

### תשתית תצוגת האינטגרציה

- ה־proxy מאפשר את ששת ה־slugs של הבריף ומנתב כל אחד לפרויקט `lg-<slug>` משלו; בדיקות הרשימה המותרת עודכנו בהתאם.
- נוספו תלות ב־`learn-booster-kit`, נתיב `/overlay-timer` ללא SSR וקובץ `example-app-list.json`. מחוץ ל־Fully הקיט מונע רינדור ומפעיל הפניה לשורש עם החלפת היסטוריה.
- `deploy:pilot` הוחלף ב־`deploy:integration`, שמגדיר חשבון וענף preview מפורשים. פקודת הייצור לא הופעלה.
- `bun run check` ובדיקות `tests/game-proxy.test.ts` עברו. הבנייה עברה והפריסה לענף `integration` הצליחה. הפורטל החזיר 200; `/overlay-timer` הפנה לשורש מחוץ ל־Fully ללא טיימר ושגיאות דף.

---

## 2026-05-16 01:30

### שדרוג מ-template ריק לפורטל מלא + פריסה ל-Cloudflare Pages

הפיכת `apps/main` מ-skeleton של SvelteKit לפורטל-משחקים שמקשר ל-משחקי הפרויקט, ופרוס באופן עצמאי ל-Cloudflare Pages תחת `learn-games`.

#### מה בוצע?

**1. שדרוג ל-Cloudflare Pages**

- `package.json`: הוספת `@sveltejs/adapter-cloudflare@^7.2.4` ו-`wrangler@^4.56.0`, ו-script `deploy` להפעלת `wrangler pages deploy`
- `svelte.config.js`: החלפת `adapter-auto` ב-`adapter-cloudflare`
- `wrangler.jsonc` (חדש): קונפיג Pages עם `nodejs_compat`, project name `learn-games`

**2. עיצוב פורטל מלא ב-`+page.svelte`**

- Hero עם סטטיסטיקה (מונה משחקים זמינים) ועיצוב יוקרתי
- Grid של כרטיסי משחק (responsive: 1/2/3 עמודות), 7 גוונים (rose/sky/emerald/amber/violet/teal/indigo)
- כל כרטיס מציג: אייקון, סטטוס pill, קטגוריה, כותרת, תיאור, נתיב פרויקט (LTR), כפתורי "פרודקשן" + "גרסת פיתוח" (אופציונלי)
- אנימציות hover, צללים מעודנים, `color-mix` עם CSS custom properties

**3. תמיכת RTL מלאה**

- `layout.svelte`: עטיפת `<div lang="he" dir="rtl">` סביב `children`
- `layout.css`: `html { direction: rtl }` + reset CSS גלובלי + רקע `#f7f2e8` קבוע

**4. הרחבת מודל המשחק**

- `defaults.ts`: הוספת `devHref?: string` ל-`AvailableGame` interface
- מולא URL של dev לכל המשחקים שיש להם subdomain dev (wordys, train-addition, passcode, jigsaw, find-letter)
- תיקון URL של readFaster (`read-faster.vercel.app` → `read-faster-tzlev.vercel.app`)
- jigsaw: הוחלפו ה-hrefs — `href` עכשיו פרודקשן, `devHref` הוא הישן

**5. עדכון `language.ts`**

- `openGameLabel`: "פתח משחק" → "פרודקשן"
- חדש: `openDevLabel: "גרסת פיתוח"`
- `readFaster.title`: "קוראים מהר" → "האצת קריאה"

**6. עדכון בדיקות**

- `page.svelte.spec.ts`: בדיקה חדשה שמוודאת שכל משחק ב-`AVAILABLE_GAMES` מקבל קישור עם כותרת המשחק. שמות הבדיקות הוסבו לעברית.

**7. root package.json**

- הוספת `packageManager: "bun@1.3.13"` (declaration רשמי לתאימות סקריפטים)

#### החלטות ארכיטקטורה

- **שני קישורים פר משחק (פרודקשן + dev)**: במקום קישור יחיד, נחשפים שתי סביבות. מאפשר למורה לבדוק גרסה חדשה לפני שמשתמשים שם, וגם לסוכן לפתח על dev בלי לשבר את חוויית התלמיד.
- **`main` נפרס בנפרד תחת `learn-games`**: לא כחלק מ-deploy מאוחד למונוריפו. שומר על אסטרטגיית "deploys נפרדים" של פלטפורמת-המשחקים, ומאפשר עדכון של ה-portal בלי לפרוס מחדש את כל המשחקים.
- **תוכן הפורטל מודולרי דרך `AVAILABLE_GAMES`**: ניתן להוסיף משחק חדש לפורטל בעריכת `defaults.ts` + `language.ts` בלבד, בלי לגעת ב-`+page.svelte`.

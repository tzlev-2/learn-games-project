# יומן פיתוח — apps/main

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

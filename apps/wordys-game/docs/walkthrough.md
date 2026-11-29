# יומן פיתוח - Wordy's

## 2026-11-29 20:39 IST

### שוחזרו המקלדת העברית ומתגי ההגדרות ממשוב משתמש

#### מה בוצע?

- `VirtualKeyboard.svelte` חזר לשלוש השורות המקוריות, עם מחיקה מימין בשורה העליונה ורווח בתחתית. במצב ממוקד האותיות שאינן נדרשות מוסתרות ומנוטרלות בלי לשנות את מיקומן; סימנים נוספים מהמילה מוצגים בשורה נפרדת. פרופורציות המקשים והצבעים הוחזרו; ריווח מידתי שומר את השורות גם ב־320px.
- סדר השורות מרוכז ב־`language.game.keyboardRows`; `keyboardKeys` עדיין מאפשר את כל תווי המטרה, כולל ספרות וסימנים מחוץ ל־BMP. לוגיקת ההקלדה, הנעילה, המחזק, התוכן וה־Result נשמרה.
- רכיב `SettingsSwitch.svelte` מקומי להגדרות מציג checkbox נגיש כמתג 44×24, עם מצב מסומן ופוקוס. ה־label נשאר אזור לחיצה בגובה 48px לפחות. הרכיב משמש גם במתג הרמז; אין שינוי רכיבי הקיט או משחקים אחרים.
- `keyboard-appearance.test.ts` מוסיף הגנה על הסדר, המיקומים בשני מצבי המקלדת, גלישה, ממדי המתג, לחיצה על תווית, Space ושמירה לאחר רענון. תוכנית הבדיקות עודכנה: יעד 70×70 גורף הוחלף בשימור שורות המקור לפי משוב המשתמש.

#### בדיקות ומגבלות

- `bun run check`: ללא שגיאות ואזהרות; 104 בדיקות יחידה/דפדפן עברו; `bun run build` עבר. ארבעת רכיבי Svelte שנכתבו נבדקו ב־MCP הרשמי ללא issues/suggestions.
- 12 תרחישי E2E עברו, ובהם חמש בדיקות המראה החדשות ושבע בדיקות הקלט/הסשן הקיימות. חמש בדיקות המראה עברו שוב אחרי הוספת assertions לשגיאות דפדפן וקונסול.
- התוצר נבדק בפועל בכתובת הציבורית הזמנית: צילומי baseline ותוצר נפתחו לעין במחשב, טאבלט ו־portrait, ב־full/focused ובהגדרות, וגם במסכי בחירה וניהול. שבע זרימות ציבוריות עברו, כולל Unicode, נעילה בהצלחה, רמז, חזרה מהגדרות והתמדה. מזהה גרסת התוצר הציבורי תואם לבנייה המקומית.
- דוח, צילומי ההשוואה ולוגים נשמרו ב־`orchestrator-tasks/wordys-ui-feedback/` מחוץ לריפו. בדיקות הזרימה משתמשות במדיה ובתוכן QA סינתטיים; אינן בדיקת איכות שמע או השלמת נכסי התוכן הקיימים. לא בוצעו מיזוג, פריסה קבועה או שינוי מכשירים.

#### מעקפים ופתרונות

- preview ישן ששירת בזמן החלפת build יצא עם ENOENT לשם asset ישן. ההורה הפעיל מחדש את השרת הקיים באותו פורט; המנהרה נשמרה. רק לאחר HTTP200 והרצת הזרימות הציבוריות התקבל האימות. צילום baseline ראשון ללא hydration נפסל ונוצר מחדש לאחר תיקון allowlist בסביבת QA הפרטית.

## 2026-11-29 17:46 — נחתם אימות מימוש Wordys והקיט

- הושלמו תיקוני רצף המשחק, סף המחזק, התוכן וההגדרות ב-`learn-games-project` לפי המדיניות המאושרת. Wordys: 104 יחידה/דפדפן, 22 production E2E ו-14 זרימות עם מנועי השמע והמחזק המקוריים; קיט: 520 יחידה (1 skipped ו-9 todo קיימים) ו-47 בדיקות UI. בדיקות check בחבילות שהשתנו ובניית Wordys עברו. חתימות 41 מקורות Svelte הסופיים תואמות לבדיקת MCP ללא issues.
- פריסת הממשק: 259 מקרי משחק ו-42 admin בשבע מידות; 126 צילומי viewport בממדים מדויקים נבדקו חזותית. שבע בדיקות סיום כיסו שלוש פעולות וצריכת יתרה ידנית פעם אחת. במלאי 112 כרטיסים נמצאו 43 תמונות CDN מפוענחות ו-69 חסרות; CONTENT-01 מותן בלבד. לא נוצרו או הועלו נכסים.
- נבדק שימוש ממשי ב-find-letter, lotto, sort-cards, train-addition, passcode, jigsaw v2 ו-kit-test-screen: הגדרות, מקור מחזק מקומי וחזרה; בחירת Provider נשמרה בצרכניו. jigsaw בדק גרירה שהזיזה חתיכה ותצוגת מחזק לדוגמה; לא הורכב פאזל שלם. מגבלות הבסיס מתועדות בנפרד: 6 שגיאות Fully types בכל גרסת jigsaw, ו-unhandled init בטסט train הקיים.
- מאמת Cursor עצמאי סקר את המקור הסופי `fc2dc2f`, הריץ 47 UI ובדק Wordys עם 404 ואז retry ל-200: אירוע playing מפוענח, שני request IDs בלבד, null בסיום וללא זכאות כפולה. שגיאות רתמה מוקדמות נשמרו ותוקנו; ההכרעה מבוססת על פעולות ומדידות שהושלמו.
- הדוח המלא, מפת 24 הממצאים, A01–A12 והוראות שחזור הנתונים נמצאים ב-`orchestrator-tasks/wordys-fix-20261129/IMPLEMENTATION-REPORT.md` מחוץ לריפו. סוכני הביצוע והמאמת נסגרו לאחר אימות; עצי העבודה שלהם, שרתי QA ופרופיל Chrome פרטי נוקו. עץ המתזמר והארכיונים נשמרו למסירה. לא בוצעו מיזוג, פריסה, שינוי מכשירים או בדיקת Fully, Drive חי ואיכות TTS.


## 2026-11-29 17:18 — ריכוז תווי המקלדת ואימות viewport סופי

- סדר התווים של המקלדת המלאה הועבר מ-`input-model.ts` ל-`language.game.keyboardCharacters`, ללא שינוי תווים או סדר. הליבה נשארת ללא IO.
- תרחישי production עם Audio/TTS המקוריים עברו14/14, כולל ספים1/2/3, pause ושמירת זכאות אחרי כשל→תיקון מקור→retry. בדיקת lifecycle נפרדת לאתר מקומי עברה duration/סגירה→פירוק→ניווט, ללא pageerror ובלי iframe נוסף. T-01 נשאר תצפית נפרדת ממפת24.
- מטריצת259 משחק ו-42 admin עברה בשבע מידות. fixture96×96 גלוי ומפוענח נבדק ב-admin. צילומי viewport בממדים מדויקים נפתחו לעין, כולל ראש/אמצע/סוף במסכים הנגללים; צילומי fullPage קודמים שסבלו מקיצוץ scrollbar נשמרו כראיה היסטורית בלבד. מילים סינתטיות במטריצת פריסה אינן הוכחת התאמה סמנטית של תמונות.
- 22 production E2E עברו שוב על build משולב. הביקורת העצמאית עוד משלימה שימוש jigsaw/showcase ותרחיש פרס; הדוח החיצוני של המשימה הוא מקור תוצאות המסירה.


## 2026-11-29 17:07 — תיקון רצף משחק, תוכן, הגדרות וניווט לפי מדיניות מאושרת

#### מה בוצע?

- `lib/game/session.ts` ו-`input-model.ts` הם ליבה טהורה: מופע נפרד לכל חזרה, נעילה וספירה לפני IO, generation/effect/reward ids לסינון כפילות ו-callback ישן. controller דק ב-root מפעיל פקודות באמצעות מנועי השמע והמחזק של הקיט. סף המחזק מגיע מ-`turnsPerReward`; יתרה עוברת בסבב לולאה, ובסיום סופי אפשר לצרוך יתרה ידנית פעם אחת. כשל מחזק שומר זכאות ל-retry מפורש.
- קלט פיזי, וירטואלי ו-composition עוברים אותו מודל, כולל סימני פיסוק, ספרות ותווים מחוץ ל-BMP. הקלדה מותרת בזמן רמז; הצלחה מבטלת אותו. כיבוי errorFeedback מכבה צבע, תנועה ושמע של טעות גם במצב מתחילים.
- root שומר session בזמן מעבר בניהול; חזרה בלי שינוי משחזרת קלט והתקדמות. שינוי מילה מאפס קלט מתאים, מחיקה עוברת לתוכן תקף וחזרות חדשות נכנסות בסבב הבא. ניווט כושל מדווח ומחזיר קלט פעיל, ו-completed אינו מחיה את הכרטיס האחרון בחזרה מהניהול.
- סכמת הגדרות v5 משתמשת ב-ArkType ובמנוע המיגרציה של הקיט; drafts מספריים נבדקים לפני שמירה, שדות תקינים ומורשת נשמרים, raw מגובה לפני migration. JSON פגום וגרסה עתידית נשארים לשחזור. מתגים הם checkboxes עם label טבעי.
- עריכת תוכן משתמשת ב-core ובשירות `cardEditor` אחד. decode אמיתי נדרש לתמונה; כתיבות IDB מחכות להשלמת transaction, וכשל metadata מפצה blobs לפני החזרת Err. מחיקת cover מנקה הפניות. URLs של טופס ובעלות cache נפרדים; שינוי מילה בכרטיס CDN משאיר תמונה ומעביר הקראה ל-TTS.
- resolver מבדיל ready/loading/missing/error; אין fallback עוגייה. כרטיס חסר נשמר לניהול ולבחירה אך אינו נכנס לתרגול תמונה. `cards=` נשאר בחירה ריקה. רכיבי התמונה מציגים contain, פריסות משחק/admin נשברות וניתנות לגלילה; html מוגדר RTL.

#### בדיקות ומגבלות

- Wordys check: 0 שגיאות; 104 בדיקות יחידה ודפדפן ו-22 בדיקות production E2E עברו. production build עבר. בדיקות חדשות מכסות כשלי IO, rollback, מיגרציות, ניווט כושל, קלט ו-callback ישן; Svelte MCP רשמי: ללא issues בקבצים המשולבים.
- מלאי חי של 112 כרטיסים: 43 תמונות CDN פוענחו ו-69 חסרות/נכשלות; לא נראתה עוגייה ולא נמחקו כרטיסים. זהו מיתון CONTENT-01; רשימת החסרים נשמרה ב-`CONTENT-ASSET-GAPS.md` בתיקיית המשימה. אין כאן יצירת תמונות או העלאת נכסים.
- דוח האינטגרציה `orchestrator-tasks/wordys-fix-20261129/IMPLEMENTATION-REPORT.md` מכיל את מטריצת 24 הממצאים, A01–A12, שבע המידות, רגרסיית צרכני הקיט, ביקורת עצמאית ונתוני rollback. בדיקות הפריסה המשולבות והביקורת הן תנאי מסירה שעדיין נבדקים בעת רשומה זו.
- session אינו מבטיח התמדה אחרי סגירת דפדפן. אין הבטחת אטומיות בקריסה בין IDB ל-localStorage. לא בוצעו פריסה, שינוי טאבלטים, בדיקת Fully/Drive חי או הערכת איכות TTS.

## 2026-11-19 11:05

### מיגרציה לקומפוננטות ול-theme של הקיט (שלב 5)

המשחק עבר ל-theme ‏`wordys` של הקיט ולקומפוננטות המשותפות במסך הפתיחה, בכפתורי הניווט
ובמסך הסיום. הסאונד וההקראה עברו לכלי האודיו של הקיט.

#### מה בוצע?

- **Theme** — `<html data-theme="wordys">` ב-`app.html` (הסגנונות של הקיט כבר יובאו ב-`layout.css`).
  ‏`rounded-sm/md/lg` נעוצים ב-`layout.css` על 4/8/16px — הערכים שהיו בפועל (נמדד); בלי זה
  ה-theme מעגל אותם ל-12/20/32px והמקשים, השדות וכרטיסי ה-admin משתנים.
- **מסך פתיחה** — `StartScreen` בתוך הכרטיס הלבן המקורי. הכותרת "Wordy's" (כתום, 900, ~96px)
  מגיעה מה-tokens של `wordys`; תת-הכותרת (slate-700, bold) והריווח — דריסה מקומית על `.wd-splash`.
  התיאור עובר כ-`children`; ה-CTA הירוק ברוחב התוכן.
- **כפתורים** — ההגדרות הצף (`AdminGate` + `IconButton` + `SettingsIcon`), יציאה מהמשחק
  (`IconButton` + `XIcon`), "חזרה" במסכי הבחירה, "התחל משחק!", ושלושת כפתורי מסך הסיום — `Button`
  / `IconButton` של הקיט. הצבעים (ירוק / אפור / סגול) נשמרו דרך מחלקות `wd-btn-*` ב-`layout.css`.
- **סאונד / הקראה** — `sound.ts`: ‏`createUiSounds` עם `src` שנפתר ב-manifest (`getAssetUrl`)
  בזמן ההשמעה, `playAudio` של הקיט, ו-`speak` מעל `speakText` עם `useFully: false` — Web Speech
  בלבד, כמו קודם. שמות האותיות להקראה עברו ל-`language.letterNames`.
- **`language.ts`** (חדש, `src/lib/services/`) — המחרוזות של הקוד שהשתנה.

#### בדיקות

- `bun run check`: ‏0 שגיאות / 10 אזהרות — זהה לבסיס.
- `CI=1 bunx vitest run`: פרויקט ה-server ‏1 עבר; פרויקט ה-browser לא עולה (אין Playwright
  browser) — זהה לבסיס.
- `bun run build` עובר. צילומים (כולל admin): `learn-games-reports/p5/wordys/`.

#### הבדלים ויזואליים ידועים

1. אייקוני ההגדרות והיציאה הם SVG של הקיט במקום האימוג'י ⚙️ / ✖️.
2. כפתור "חזרה" גבוה ב-4px (`min-h` 44px של `Button sm`).

#### מה לא הוחלף

כרטיסי המדפים / הקופסאות / המילים, כפתור הרמז (עם טבעת ההמתנה שלו), המקלדת, מסכי ה-admin.

---

## 2026-05-18 21:31

### תיקון פריסה רספונסיבית: כרטיס תמונה, קוביות אותיות, מקלדת ו-ProgressWidget

המשך התיקון של גלישת קוביות אותיות (cff6fa2). הפעם תוקנו 4 בעיות שהתגלו בבדיקה חזותית
במכשירים שונים (Mobile 390, Tablet 820, Desktop 1280) דרך Playwright + linux-gui:

1. כרטיס תמונה היה צמוד לקצוות המסך (אין padding).
2. קוביות אותיות היו עם תקרה קבועה של 6.5rem גם בדסקטופ עם הרבה מקום פנוי.
3. אותיות המקלדת היו קטנות מדי בטלפון (`text-[4.5cqh]` עם container-type שגוי).
4. ProgressWidget אנכי בצד גזר רוחב יקר בטלפון.

עבודה ב-branch `wordys-responsive-layout`.

#### מה בוצע?

**1. `GameContainer.svelte` — section עם container-type: size לכרטיס תמונה**

החלפת הלוגיקה הקודמת (`aspect-square` + `max-h/w-full` + `h-auto/w-auto` + `object-contain`
על div) שעבדה לסירוגין ב-Flexbox. במקום זה:

```css
#imageSection { container-type: size; }
.image-card-frame {
  width: min(100cqi, 100cqb);
  height: min(100cqi, 100cqb);
}
```

הכרטיס הוא הריבוע הגדול ביותר שנכנס בשני הממדים של ה-section. אמין יותר מ-aspect-ratio
ב-flex children. ImageDisplay עצמו לא נגענו — הוא עדיין עם `object-cover`.

**2. `WordDisplay.svelte` + `GameContainer.svelte` — קוביות ללא תקרה, עם הגבלה לפי גובה**

הוסר משתנה `maxCubeWidth` (התקרה הקבועה של 6.5rem / 4.5rem). הוסף משתנה `totalRows`
ומועבר כ-CSS var. נוסחת רוחב קובייה כפולה:

```css
.cube {
  width: min(
    /* (א) חלוקת השורה הצרה */
    calc((100% - (var(--max-len) - 1) * var(--gap)) / var(--max-len)),
    /* (ב) הגבלה לפי גובה ה-section או svh fallback */
    calc((max(40svh, 100cqb) - (var(--total-rows) - 1) * var(--gap)) / var(--total-rows) * 5 / 7)
  );
  aspect-ratio: 5 / 7;
  container-type: inline-size;
}
```

ב-GameContainer נוסף wrapper `.word-display-section` עם מצב דואלי:

```css
.word-display-section { /* תמיד */ width: 100%; display: flex; align-items: center; justify-content: center; }
.word-display-section.is-landscape { flex: 1 1 0; min-height: 0; container-type: size; }
```

בנוסף, האות בכל קובייה נעטפה ב-`<span class="cube-letter">{item.char}</span>` עם
`font-size: 60cqw` על ה-span ולא על ה-cube — כי לפי spec של CSS Containment, אלמנט לא יכול
לשמש container לעצמו. font-size על ה-cube היה מתייחס ל-`.word-display-section`
(ה-container הקרוב הבא) ולא ל-cube עצמה.

**3. `GameContainer.svelte` — padding אנכי**

ה-div הפנימי של `#gameContent` קיבל רק `px-2` / `px-4`. שונה ל-`p-2` / `p-4` כדי שיהיה גם
padding אנכי, ושכרטיס התמונה לא ייצמד לקצה העליון של המסך.

**4. `GameContainer.svelte` — ProgressWidget אופקי בראש העמוד במסכים צרים**

נוסף state רספונסיבי:

```ts
let isNarrow = $derived(containerWidth > 0 && containerWidth < 500);
```

ב-template מופיע widget אופקי בראש העמוד כאשר `isNarrow=true`, ו-widget אנכי בצד אחרת.
ה-widget האופקי נדחף מטה ב-`pt-16` כדי לא להתחפף עם כפתורי ⚙️ ו-X (שב-no-settings layout
ב-`absolute top-4 left-4/right-4`).

**5. `VirtualKeyboard.svelte` — האות מתאימה לגודל הכפתור**

```css
.key-wrapper {
  /* היה @container (=inline-size) */
  container-type: size;
}
.key-char {
  /* היה text-[4.5cqh] שנפל ל-svh כי inline-size לא מפעיל cqh */
  font-size: min(100cqw, 70cqh);
}
```

עם `container-type: size` גם `cqw` וגם `cqh` עובדים מול ה-wrapper. `100cqw` בטוח כי אות
עברית רחבה ~60% מ-font-size — אז גם font ברוחב הכפתור המלא משאיר מרווח אופקי. `70cqh`
מגבילה את הגובה ומשאירה מקום ל-`border-b-4`. מובייל 30×48 → 30px font (היה 18px בגרסה
המקורית עם cqh שגוי וגם 25.5px בניסיון ביניים).

#### החלטות ארכיטקטורה

- **גישה דואלית ל-section של הקוביות**: ב-landscape `controlsSection` יש לו `h-full` ויש
  גובה אמיתי, אז ה-section הוא container-type: size והקוביות יודעות את הגובה דרך `100cqb`.
  ב-portrait `controlsSection` הוא `shrink-0` (תוכן-תלוי) — אם נשים שם `flex: 1 1 0` הוא
  יתכווץ ל-0 (קוביות נעלמות). הפתרון: `is-landscape` modifier שמפעיל את ה-container רק
  במצב הרחב. ב-portrait נשענים על `max(40svh, 100cqb)` שנופל ל-svh כשאין container.

- **`<span class="cube-letter">` כעטיפת אות**: לפי CSS Containment spec, "element is not its
  own container". `font-size: 60cqw` ישירות על `.cube` היה מקבל את `cqw` של ה-ancestor
  הקרוב (`.word-display-section`) — מה שגרם לאותיות ענקיות שגלשו מהקובייה. ה-span כילד
  מקבל cqw של ה-cube עצמה — בדיוק מה שאנחנו רוצים.

- **סף `isNarrow < 500px`**: מכסה את כל הטלפונים הסטנדרטיים (390-430) ומשאיר טאבלט portrait
  (820) כמו דסקטופ. בחירה מודעת על פי בקשת המשתמש.

- **`pt-16` ל-widget האופקי במקום הקטנת רוחב הווידג'ט**: `ProgressWidget` בקיט הוא
  `w-[300px]` קבוע. שינוי המידה היה דורש עריכת הקיט. במקום זה דחפנו את הווידג'ט מתחת
  לכפתורי ⚙️/X.

#### מעקפים ופתרונות

- **CSS container queries — fallback של `cqb` ל-svb**: כאשר `.cube` משתמש ב-`100cqb`
  אבל לא נמצא ancestor עם container-type: size, היחידה נופלת ל-`100svb` שזה ~100svh
  (גובה viewport). במצב כזה הקוביות היו ענקיות. הפתרון: `max(40svh, 100cqb)` — שני המקרים
  מכוסים, וברוב המצבים ב-portrait ההגבלה האמיתית מגיעה ממילא מ-row distribution הצרה.

- **תוויות ProgressWidget רק ב-lg**: ה-label "עד המחזק" מוגדר ב-ProgressWidget עם
  `hidden lg:block` — לכן בטלפון הוא לא יוצג, ובטאבלט (820 < 1024 = lg) גם לא. רק בדסקטופ
  הוא נראה. זה התנהגות קיימת של הקיט שלא שינינו.

## 2026-05-14 10:01

### תיקון `state_unsafe_mutation` ב-`cardImageStore` + תשתית E2E

מהפריסה הקודמת ל-dev התגלה ש-Svelte זרק `state_unsafe_mutation` בכל מסך admin שמרנדר רשימת כרטיסים/קופסאות/מדפים. נבנתה תשתית טסטים מינימלית שתפסה את הבאג כ-tracer bullet, ואז תוקן עם שינוי קטן ומדויק. בסיום הלולאה נוספו 4 טסטי E2E שמכסים את הזרימה המרכזית של תמונות מותאמות.

#### מה בוצע?

**1. תשתית טסטים (`e2e/_helpers/`)**

- `console.ts` — `trackErrors(page)` מאזין ל-`console.error` ול-`pageerror`, מסנן noise מוכר (`VITE_GOOGLE_DRIVE_*`, `learn-booster` API key, favicon 404).
- `fixtures.ts` — מרחיב את `test` של Playwright עם fixture `errorTracker` שמספק אוטומטית `consoleErrors` ו-`pageErrors` לכל טסט.
- `admin.ts` — helpers משותפים: `TINY_PNG` (Buffer), `addCardWithImage(page, word)`, `getIDBCardImages(page)` (שולף ישירות מ-IndexedDB דרך `page.evaluate`), `getCardImageLocator(page, word)`.

**2. Tracer bullet — `admin-shelves-renders-clean.test.ts`**

- ניווט יחיד ל-`/admin/shelves` + ציפייה ש-`pageErrors` ו-`consoleErrors` ריקים. עוצר את `state_unsafe_mutation` בלי שום אינטראקציה.
- ירוץ אדום *לפני* התיקון. שימש כ-spec לתיקון.

**3. תיקון `card-images.svelte.ts`**

עטיפת כל ה-logic האסינכרוני של `cardImageStore.get(cardId)` ב-`queueMicrotask(...)`:

```ts
get(cardId: string): string | null {
  if (cache.has(cardId)) return cache.get(cardId)!;
  if (typeof indexedDB === 'undefined') return null;
  if (inFlight.has(cardId)) return null;

  // get() נקראת לעיתים קרובות מתוך render. מוטציה של SvelteSet/SvelteMap
  // בזמן render אסורה (state_unsafe_mutation). לכן דוחים את כל המוטציות.
  queueMicrotask(() => {
    if (cache.has(cardId)) return;
    inFlight.add(cardId);
    dbGet(cardId)
      .then(blob => cache.set(cardId, blob ? URL.createObjectURL(blob) : null))
      .catch(e => { console.error(...); cache.set(cardId, null); })
      .finally(() => inFlight.delete(cardId));
  });

  return null;
}
```

**4. ארבעה טסטים נוספים שמכסים את ה-flow המרכזי**

- `admin-add-card-with-image.test.ts` — מילוי טופס + העלאת קובץ + לחיצה על "הוסף" → הכרטיס מופיע ברשימה עם `blob:` URL.
- `admin-card-image-persists-after-reload.test.ts` — אחרי `page.reload()` הכרטיס עדיין שם, וה-`src` חוזר ל-`blob:` תוך timeout של Playwright (=מאשר תגובתיות של הקאש אחרי טעינה מ-IDB).
- `admin-card-image-visible-in-game-flow.test.ts` — מוסיפים ב-admin, מנווטים ל-`/select/...` (תמונה blob:), בוחרים, מתחילים משחק, ב-`/game/...` התמונה עדיין `blob:`.
- `admin-delete-card-cleans-idb.test.ts` — שאילתת IDB ישירה לפני ואחרי מחיקה, מאמת ירידה ב-entry אחד + הכרטיס נעלם מה-DOM.

#### החלטות ארכיטקטורה

- **`queueMicrotask` ולא `setTimeout(0)`**: microtask רץ מיד אחרי ה-render הנוכחי (לפני ש-browser מצייר), כך שהמשתמשת לא רואה הבהוב מ-CDN ל-blob:.
- **`expect(errorTracker.pageErrors).toEqual([])`** כפעולה אחרונה בכל טסט: רשת ביטחון אוניברסלית. כל regression שמכניס שגיאה כלשהי לקונסול יתפס מיידית, גם בלי טסט ספציפי לו.
- **`KNOWN_NOISE` כ-allow-list ולא deny-list**: רק שגיאות שאומתו ידנית כלא-באגים מסוננות. דורש fix-it-forward לכל שגיאה חדשה — אבל זה מה שאנחנו רוצים.

#### מעקפים ופתרונות

- **`state_unsafe_mutation`** — ראה למעלה.
- **`setInputFiles` לא מטריגר `change` ב-CDP attach** (נצפה ב-walk-through ידני ב-linux-gui). ב-Playwright "אמיתי" (`@playwright/test`) זה כן עובד, אז הטסטים עוברים.

#### קבצים ששונו

- `src/lib/services/card-images.svelte.ts` — תיקון הבאג.
- `e2e/_helpers/{console,fixtures,admin}.ts` — חדש.
- `e2e/admin-*.test.ts` — חמישה טסטי E2E חדשים.
- `docs/test-plan.md` — תוכנית בדיקות כללית (נכתבה כמפת חום של עדיפויות, לא TODO).

---

## 2026-05-13 20:05

### תמונות מותאמות לכרטיסים — אחסון ב-IndexedDB

עד כה, ה-UI ב-admin לקבלת תמונה לכרטיס היה דקורטיבי בלבד: הקובץ נקרא, הוצגה תצוגה מקדימה, אבל בלחיצה על "הוסף" הוא הושמט בשקט (הערה בקוד: "imageUrl is removed from Card type. For now, ignoring manual image URL setting as it's auto-derived from ID"). הכרטיס נשמר רק עם `id` ו-`word`, והתמונה נטענה מ-CDN לפי `{id}.png` — מנגנון שמצפה שמישהו יעלה ידנית קובץ ל-Cloudflare R2 עם השם המתאים. בפועל — חוסר תאימות בין ה-UI לארכיטקטורה.

#### מה בוצע?

**1. שירות חדש: `card-images.svelte.ts`**

- שכבת IndexedDB דקה: DB `wordys-game-images`, object store `cards`, key=cardId, value=`{id, blob, savedAt}`.
- Cache תגובתי מבוסס `SvelteMap`/`SvelteSet` (מ-`svelte/reactivity`) — מפתח=cardId, ערך=`blob:` URL או null.
- API ציבורי:
  - `cardImageStore.get(cardId)` — **תגובתי**. מחזיר URL מיידי אם בקאש; אחרת מתחיל טעינה אסינכרונית ומחזיר null. כשהטעינה מסתיימת, ה-Map מתעדכן ו-Svelte מבצע re-render אוטומטית בכל קומפוננטה שהשתמשה בערך.
  - `.save(cardId, blob)` — שמירה ל-IDB + עדכון קאש (יוצר `blob:` URL חדש, משחרר ישן).
  - `.remove(cardId)` — מחיקה מה-IDB + `URL.revokeObjectURL` + עדכון קאש.
- מטפל ב-SSR: אם `typeof indexedDB === 'undefined'` — מחזיר null ולא ניגש ל-IDB.

**2. `assets.ts` — פונקציה חדשה `getCardImage(card)`**

- מעדיפה תמונה מותאמת מ-IDB (`cardImageStore.get(card.id)`), אחרת נופלת ל-`getCardImageUrl(card.id)` (CDN).
- `getAssetUrl()` תוקנה לכבד גם `blob:` ו-`data:` URLs (לא להוסיף להם prefix של ה-CDN).

**3. `image-helpers.ts`, `GameContainer.svelte`, `admin/shelves/[shelfId]/[boxId]/+page.svelte`, `select/[shelfId]/[boxId]/+page.svelte`**

- כולם הוסבו מ-`getCardImageUrl(card.id)` ל-`getCardImage(card)` — כך שתמונות מותאמות מ-IDB יוצגו בכל מקום (משחק, בחירת כרטיסים, ממשק ניהול, תצוגות מקדימות).

**4. `shelvesStore` — ניקוי בעת מחיקה**

- `addCard` עכשיו מחזיר את ה-id החדש (כדי שנוכל לשמור את התמונה מיד לאחר היצירה).
- `deleteCard`, `deleteBox`, `deleteShelf` קוראים ל-`cardImageStore.remove(...)` רקורסיבית — מונע נכסים יתומים ב-IDB.

**5. `admin/shelves/[shelfId]/[boxId]/+page.svelte` — תיקון טופס הוספה/עריכה**

- שמירה של `File` כ-state (במקום data URL מסורבל).
- תצוגה מקדימה דרך `URL.createObjectURL` (מהיר, ללא overhead של base64).
- `URL.revokeObjectURL` בכל reset/replace למניעת memory leaks.
- במצב עריכה: אם התלמיד לא מחליף תמונה, התמונה הקיימת נשמרת.
- `previewUrl` (derived): קובץ חדש > תמונה קיימת מ-IDB > כלום.

#### החלטות ארכיטקטורה

- **IndexedDB ולא localStorage**: localStorage מוגבל ל-5–10MB, מאחסן רק strings (=base64 עם 33% overhead), וסינכרוני (חוסם UI). IndexedDB תומך ב-Blob native, אסינכרוני, ויכול להגיע ל-gigabytes.
- **`Pick<Card, 'id'>` ב-`getCardImage`**: הפונקציה לא צריכה את כל ה-Card — רק את ה-id. שימוש ב-`Pick` מקל על call sites שיש להם רק חלק מהאובייקט.
- **לא הוספנו `hasCustomImage?: boolean` ל-`Card`**: הקאש משמש כ-cache + הצהרה. בדיקה אחת מול IDB ברינדור הראשון של כל כרטיס מספיקה; אחרי זה הקאש מטפל.

#### מעקפים ופתרונות

- **`$state(new Map())` *לא* תגובתי**: זו הייתה הטעות הראשונית — חשבתי ש-`$state` הופך כל Map לתגובתי. בפועל, Svelte 5 לא עוטף Map/Set/Date ב-Proxy (built-ins מוגנים), וצריך `SvelteMap`/`SvelteSet` מ-`svelte/reactivity`. הסימפטום: התמונה נטענה מ-IDB, הקאש התעדכן, אבל הקומפוננטה לא רינדרה מחדש. **ESLint עם `svelte/prefer-svelte-reactivity` תופס את הגרסה הגלויה (`new Set()`), אך לא את `$state(new Map())` — כלומר אין הגנה אוטומטית מלאה. צריך לזכור ידנית.**
- **שגיאות SSR**: בקריאה ראשונה ב-SSR ל-`cardImageStore.get`, ה-IDB לא זמין. נוסף קצר-מסלול: `if (typeof indexedDB === 'undefined') return null;` — מונע מילוי הקונסול בשגיאות.

#### קבצים ששונו

- `src/lib/services/card-images.svelte.ts` (חדש)
- `src/lib/services/assets.ts`
- `src/lib/utils/image-helpers.ts`
- `src/lib/stores/shelves.svelte.ts`
- `src/routes/(no-settings)/game/[shelfId]/[boxId]/_components/GameContainer.svelte`
- `src/routes/(no-settings)/select/[shelfId]/[boxId]/+page.svelte`
- `src/routes/admin/shelves/[shelfId]/[boxId]/+page.svelte`

---

## 2026-05-13 18:54

### ריפקטור `WordDisplay` — תיקון גלישת קוביות אותיות מחוץ לפריים

הוחלף מנגנון המידות של אריחי האותיות. הבעיה: בכרטיס "מודיעין עילית" הקוביות גלשו אופקית מחוץ למסך כי החישוב לא התחשב במספר האותיות במילה. בוצע ריפקטור שמייצר רוחב קובייה אחיד לכל השורות, הנגזר משורת המילים הארוכה ביותר. שולב עם פיצ'ר `beginnerMode` הקיים (אותיות שהושלמו בירוק, אותיות עתידיות מטושטשות).

#### מה בוצע?

**1. פיצול לוגי לשורות**

- כל מילה מקבלת שורה משלה בנפרד; אריח הרווח מוצמד לסוף המילה הקודמת באותה שורה (במקום `flex-wrap` גלובלי שאיפשר שתי המילים בשורה אחת).
- זה גם מבטיח התנהגות עקבית — כל מילה תמיד תופיע בשורה משלה, לא תלוי בגודל המסך.

**2. חישוב גודל קובייה אחיד**

- כל הקוביות מקבלות אותו רוחב, הנקבע לפי השורה הארוכה ביותר: `min(calc((100% - gaps) / max-len), max-cube-w)`.
- שורות קצרות מתמרכזות (`justify-content: center`) — לא נמתחות לרוחב המקסימלי.
- `aspect-ratio: 5/7` נשמר.

**3. גודל גופן רספונסיבי לפי הקובייה עצמה**

- כל קובייה מקבלת `container-type: inline-size`, וגודל הגופן הוא `clamp(1.25rem, 55cqw, 4.5rem)` — האות מתאימה את עצמה לרוחב הקובייה האמיתי.

**4. שילוב עם beginnerMode**

- שמירה על הלוגיקה הקיימת מ-`776bd78`: `isCompleted` (ירוק), `isCurrent` (הדגשה צהובה רגילה), `isFuture` (`opacity-25 blur-[2px]` כשמופעל מצב מתחילים).
- שינוי שמות פנימיים: `isCurrent` במקור החדש מתייחס לאינדקס בלבד, ו-`shouldHighlight` הוא הדגל המורכב (`highlightCurrentChar && isCurrent && (mode !== 'hidden' || forceShow)`).

#### החלטות ארכיטקטורה

- **רוחב אחיד בין שורות**: נבחר על פני "רוחב עצמאי לכל שורה" כי מילה קצרה עם קוביות ענקיות לצד מילה ארוכה עם קוביות זעירות נראית לא-מאוזנת ויוצרת חיווי דרגות שלא מכוון.
- **`@container inline-size` במקום `size`**: לא נדרש כי משתמשים רק ב-`cqw` (רוחב). שימוש ב-`size` היה דורש `container-type: size` שמשפיע על כל ה-layout החיצוני.

#### מעקפים ופתרונות

- **למה זה היה שבור קודם**: הקוד הישן השתמש ב-`w-[clamp(45px,11cqh,150px)]` — אבל `cqh` דורש `container-type: size`, וב-Tailwind `@container` נותן רק `inline-size`. התוצאה: `cqh` נופל ל-svh (גובה ה-viewport) — הגודל מנותק לחלוטין מהמיכל בפועל. במסך 950px → 11cqh = 105px → 7 קוביות = 735px + רווחים, גלישה בטוחה.

#### קבצים ששונו

- `src/routes/(no-settings)/game/[shelfId]/[boxId]/_components/WordDisplay.svelte`
- `vite.config.ts` — הוספת `allowedHosts: ['.tuns.sh', '.trycloudflare.com', '.ngrok-free.app']` כדי שמנהרות לבדיקות חיצוניות יעבדו.

#### עבודה בענף

- `fix/wordys-word-display-overflow` (rebased על `dev` שהביא את הקומיטים `776bd78` + `fbfe5bb`).

---

## 2026-04-02 23:00

### תיקון TTS — שמות אותיות מנוקדים + סדר השמעה

תיקון פיצ'ר הקראת האותיות ותזמון ההשמעה.

#### מה בוצע?

**1. שמות אותיות מנוקדים**

- הוספת מיפוי `HEBREW_LETTER_NAMES` ב-sound.ts: כל אות ממופה לשמה המנוקד (א → אָלֶף, ב → בֵּית וכו').
- פונקציה חדשה `speakLetter(char)` שמשתמשת במיפוי ומקריאה את השם המלא.

**2. תיקון סדר השמעה**

- צליל הצלחה/שגיאה מושמע **קודם**, הקראת שם האות מושהית ב-500ms.
- `playCardAudio()` מחזיר `Promise` ומ-`await` ב-`handleSuccess` — מונע חיתוך של קריאת המילה ע"י "כל הכבוד!".

#### מעקפים ופתרונות

- **חפיפת צלילים**: `playSuccess()`/`playError()` (Audio API) ו-`speakLetter()` (Web Speech API) נשמעו בו-זמנית. הפתרון: `setTimeout(() => speakLetter(char), 500)` — השהייה קצרה שנותנת לצליל לעבור לפני ההקראה.

---

## 2026-04-02 22:00

### מצב מתחילים + הקראת אותיות

הוספת שני פיצ'רים חדשים: **מצב מתחילים** (beginnerMode) שמספק הכוונה מלאה לתלמידים מתחילים, ו**הקראת אותיות** (speakLetters) שמשמיעה את האות בעת לחיצה.

#### מה בוצע?

**1. מצב מתחילים (`beginnerMode`)**

- לחיצה על אות שגויה: צליל שגיאה, האות לא נכתבת (התעלמות מטעויות).
- לחיצה על אות נכונה: צליל הצלחה, האות ב-WordDisplay הופכת לירוקה.
- אותיות עתידיות מטושטשות (`opacity-25 blur-[2px]`), אותיות שהושלמו בירוק.
- חסימה במקלדת וירטואלית (GameContainer) ופיזית (`beforeinput` ב-TypingInput).

**2. הקראת אותיות (`speakLetters`)**

- הקראת האות ב-TTS בעת לחיצה על מקש (נכון או שגוי).
- עובד עם מקלדת וירטואלית (`speak` ב-GameContainer) ופיזית (`keydown` ב-TypingInput).
- הגדרה עצמאית, לא תלויה במצב מתחילים.

**3. תיקון SSR**

- תוקנה בדיקת `localStorage` ב-settings.svelte.ts — הבדיקה `typeof globalThis?.localStorage !== 'undefined'` הוחלפה בבדיקת `typeof getItem/setItem === 'function'` למניעת שגיאת SSR ב-Bun.

**4. הגדרות**

- גרסת סכמה עלתה ל-4.
- שני toggles חדשים בדף ההגדרות: "מצב מתחילים" (בראש) ו"הקראת אותיות" (אחרי חיווי שגיאה).

#### החלטות ארכיטקטורה

- **`beforeinput` במקום revert ב-`$effect`**: נבחר `beforeinput` עם `preventDefault()` לחסימת תווים שגויים ממקלדת פיזית — מונע הבהוב ויזואלי שהיה נגרם מכתיבה ומחיקה מיידית.
- **TTS בשני מקומות**: הקראת אות מפוצלת בין GameContainer (מקלדת וירטואלית) ו-TypingInput/keydown (מקלדת פיזית) כדי למנוע הקראה כפולה.

---

## 2026-02-21 00:00

### הסרת @source עם path יחסי ל-learn-booster-kit

#### מה בוצע?

**`src/routes/layout.css`**

- הוחלף `@source "../../../../packages/learn-booster-kit"` ב-`@import 'learn-booster-kit/styles'`.
- הpackage מייצא כעת `styles.css` עם `@source '.'` — הצרכן לא צריך לדעת את מבנה הקבצים הפנימי.

---

## 2026-01-15 21:30

### תיקון לחיצות כפולות על כפתור המחזק

נוסף מנגנון השבתה מיידית של כפתור המחזק לאחר לחיצה אחת, למניעת הפעלות כפולות כשהתלמיד חוזר מהמחזק.

#### מה בוצע?

**1. מניעת לחיצות כפולות**

- הוספת משתנה מצב `isRewardPending` למעקב אחר לחיצה על כפתור הפרס.
- יצירת פונקציה עוטפת `handleRewardClick()` שמגדירה את המצב וקוראת ל-callback.
- השבתת הכפתור מיידית עם הלחיצה (`disabled={isRewardPending}`).

**2. משוב ויזואלי**

- הוספת עיצוב למצב מושבת: שקיפות 50%, סמן "לא זמין", והסרת אנימציית pulse.

#### קבצים ששונו

- `src/routes/(no-settings)/game/[shelfId]/[boxId]/_components/CompletionScreen.svelte`

---

## 2025-12-24 19:30

### סידור מבנה קומפוננטות (Co-location)

בוצע ארגון מחדש של מבנה הקומפוננטות בהתאם לעיקרון Co-location - מיקום קומפוננטות ייחודיות לדף בתוך תיקיית `_components`.

#### מה בוצע?

**1. העברת קומפוננטות**

- 8 קומפוננטות הועברו מ-`src/lib/components` ל-`src/routes/(no-settings)/game/[shelfId]/[boxId]/_components`:
  `GameContainer`, `ImageDisplay`, `WordDisplay`, `TypingInput`, `Feedback`, `CompletionScreen`, `VirtualKeyboard`, `HintButton`
- `SettingsControls` הועבר ל-`src/routes/admin/settings/_components`
- `src/lib/components` נמחק (היה ריק)

**2. עדכון imports**

- עודכנו כל ה-imports בדפי +page.svelte לנתיבים יחסיים

---

## 24/12/2025 - הוספת תצוגה מקדימה למחזק בהגדרות

נוספה אפשרות לראות את המחזק בפעולה ישירות מתוך מסך ההגדרות ב-`wordys-game`.

### 🚀 מה בוצע

1.  **ממשק ניהול (Admin UI)**:
    - נוסף כפתור "הצגת דוגמה" בתוך רכיב `SettingsControls.svelte` (בחלק של הגדרות המחזק).
    - השינוי מאפשר למתפעל לבדוק את הגדרות הבוסטר (וידאו/אפליקציה/אתר) ולוודא תקינות לפני שמתחילים לשחק עם הילד.

2.  **לוגיקה**:
    - שימוש בפונקציה `boosterService.triggerReward` להפעלת המחזק עם הקונפיגורציה הנוכחית של הטופס.

## 17/12/2025 Walkthrough - Mobile Keyboard Fix

תיקנתי את הבעיה שבה המקלדת המובנית של הטלפון הייתה קופצת ומסתירה את המסך בעת שימוש במקלדת הווירטואלית של המשחק.

### מה בוצע?

**1. מניעת מקלדת מובנית (Native Keyboard Prevention)**

- **inputmode="none"**: הוספתי הגדרה זו לשדה הקלט (`TypingInput`) כאשר המקלדת הווירטואלית פעילה.
- **משמעות**: הדפדפן מבין שאין להציג מקלדת רכה (Software Keyboard), אך השדה עדיין נשאר בפוקוס ומאפשר הקלדה דרך הממשק שלנו.

## 16/12/2025 Walkthrough - Progress Widget (ווידג'ט התקדמות)

נוסף ווידג'ט המציג לתלמיד באופן ברור (ויזואלי וטקסטואלי) את התקדמותו לקראת הבוסטר (המחזק).

### מה בוצע?

**1. ווידג'ט התקדמות (`ProgressWidget`)**

- **רכיב חדש**: פס התקדמות אנכי המציג "X/Y" (למשל "1/3").
- **מיקום קבוע**: הווידג'ט ממוקם כעמודה קבועה מימין לתוכן המשחק בכל הגדלים (כולל מובייל), מה שמבטיח נראות תמידית.
- **לוגיקה חכמה**: חישוב דינמי של גודל ה"באץ'" (Batch) הנוכחי. אם נותרו פחות מילים מהמוגדר למחזק, הווידג'ט מתאים את עצמו (למשל "1/1").

**2. שינויי פריסה (Layout)**

- **GameContainer**: שדרוג המבנה ל-`flex-row` ראשי המכיל את הווידג'ט והמשחק זה לצד זה.

**3. אימות**

- `npm run check` עבר בהצלחה.

## 14/12/2025 Walkthrough - Space Key Support

הוספתי תמיכה במקש רווח במקלדת הווירטואלית.

### מה בוצע?

**1. מקלדת וירטואלית (Virtual Keyboard)**

- **מקש רווח**: נוסף מקש רווח בשורה נפרדת בתחתית המקלדת.
- **מקשים ריקים**: נוספו מקשים "ריקים" (Spacers) משני צידי מקש הרווח למראה מקלדת טבעי יותר.
- **עיצוב**: מקש הרווח רחב (40%), והמקשים הריקים הם בגודל סטנדרטי (כמו שאר המקשים).
- **נגישות**: נוספה תווית `aria-label` לנגישות.

## 14/12/2025 Walkthrough - Hint Mechanism (מנגנון רמז)

הוספתי מנגנון רמז המסייע לתלמידים כאשר המילה מוסתרת.

### מה בוצע?

**1. כפתור רמז (Hint Button)**

- נוסף כפתור נורה (💡) המופיע רק כאשר מצב תצוגת המילה הוא `hidden`.
- לחיצה על הכפתור חושפת את המילה למשך זמן קצוב ומשמיעה אותה.

**2. הגדרות וניהול (Settings)**

- **משך רמז**: ניתן להגדיר כמה זמן המילה תהיה חשופה (ברירת מחדל: 1.5 שניות).
- **זמן צינון (Cooldown)**: ניתן להגביל את תדירות השימוש ברמז ע"י קביעת זמן המתנה בין לחיצות.
- **מיקום**: כפתור הרמז ממוקם משמאל לשדה הקלט, בעיצוב עגול ובולט.
- **הפעלה/כיבוי**: הוספת מתג ראשי להפעלת או ביטול מנגנון הרמז. ההגדרות מופיעות רק במצב "מוסתר" ונפתחות באנימציית החלקה (`slide`).
- **חיווי ויזואלי**: כאשר הכפתור בצינון, מוצג שעון ספירה לאחור ומעגל התקדמות גרפי.

**3. רכיבים**

- `HintButton.svelte`: קומפוננטה חדשה לניהול הויזואליה של הכפתור.
- `GameContainer.svelte`: שילוב הלוגיקה והטיימרים.
- `SettingsStore`: הוספת השדות `hintDuration` ו-`hintCooldown`.

**4. אימות**

- `bun run check` עבר בהצלחה (0 שגיאות) לאחר תיקון שגיאת סינטקס.

## 14/12/2025 Walkthrough - Hint Refinement & Design Patterns

חידדנו את התנהגות הרמז ושיפרנו את ארכיטקטורת הקוד והעיצוב.

### מה בוצע?

**1. שיפור מנגנון הרמז (Hint Logic)**

- **חשיפה על הכרטיסים**: במקום להציג כרטיס נפרד ("Whole Word"), הרמז כעת חושף את האותיות בתוך הכרטיסים הריקים הקיימים. זה שומר על ההקשר הוויזואלי ומרגיש טבעי יותר.

**2. ארכיטקטורה ועיצוב (Design Patterns)**

- **Container/Presenter**: הוגדרה ויושמה תבנית עיצוב המפרידה בין האחריות לפריסה (Layout) לבין האחריות לנראות (Visuals).
  - **יישום**: ב-`HintButton`, האלמנט החיצוני (`<button>`) אחראי על הגודל והמיקום (`w-14 h-14`), והאלמנט הפנימי (`<div>`) אחראי על העיצוב (`bg-white`, `shadow`, `border`).
  - **יתרונות**: מאפשר אנימציות נקיות (ללא דחיפת אלמנטים שכנים) ושימוש חוזר קל.
- **תיעוד**: הכלל נוסף למסמך `GEMINI.md` תחת פרק העיצוב.

**3. ממשק משתמש (UI)**

- **כפתור רמז**: עיצוב תלת-מימדי משופר (צל, גבול תחתון עבה) למראה "משחקי" ולחיץ.

## 13/12/2025 Walkthrough - Word Display Mode & Settings Refactor

הוספתי פיצ'ר חדש המאפשר להציג את המילה ככרטיס שלם "גלובלי" (Whole Word Reading) במקום כאותיות נפרדות, לטובת תרגול קריאה גלובלית. בנוסף, בוצע שדרוג וניקוי יסודי של מנגנון ההגדרות.

### מה בוצע?

**1. מצב תצוגת מילה (Word Display Mode)**

- **תמיכה ב-3 מצבים**:
  1. **אותיות נפרדות (`letters`)**: המצב הקיים.
  2. **מילה שלמה (`word`)**: המילה מוצגת ככרטיס אחד גדול וברור.
  3. **מוסתר (`hidden`)**: המילה מוסתרת (לאתגר זיכרון/הכתבה).
- **Settings API**: הוחלף המשתנה הבוליאני `showWord` ב-Enum חדש `wordDisplayMode`.

**2. שדרוג תשתית ההגדרות (Settings Store Refactor)**

- **ניקוי קוד (Clean Code)**: הקוד ב-`SettingsStore` פוצל לפונקציות ברורות: `load` (טעינה), `save` (שמירה), ו-`migrate` (מיגרציה).
- **תאימות לאחור (Migration)**: נכתבה לוגיקה חכמה שיודעת להמיר את ההגדרות הישנות (של המשתמשים הקיימים) למבנה החדש באופן שקוף.
- **תיעוד**: נוספו הערות בעברית לכל שדות ההגדרות והפונקציות.
- **תמציתיות**: שימוש בסינטקס מודרני (`...this`) לשמירה יעילה של ההגדרות.

**3. ממשק משתמש (UI)**

- **Settings Controls**: הוחלף המתג (Toggle) הפשוט של "הצג מילה" בתפריט בחירה (Dropdown) המציג את 3 האפשרויות בצורה ברורה.
- **WordDisplay**: עודכן הרכיב לתמוך ויזואלית בכל אחד מהמצבים, כולל עיצוב מותאם לכרטיס ה"מילה השלמה".

**4. ביצועים (Performance)**

- **Preload Assets**: נוסף מנגנון טעינה מוקדמת (Preload) לכל הנכסים (תמונות וסאונד) מיד עם פתיחת המשחק.
  - הפונקציה `preloadAllAssets` ב-`assets.ts` רצה ברקע (`onMount` ב-Layout הראשי) ומבטיחה שכל התמונות והצלילים יהיו זמינים מיידית במטמון הדפדפן, ללא עיכובים בזמן המשחק.
  - **חדש**: נוספה הפונקציה `preloadCards(ids)` המאפשרת לטעון רשימה ספציפית של כרטיסים (למשל, רק של שלב מסוים) אם נרצה בעתיד לחסוך בתעבורה.

---

# 13/12/2025 Walkthrough - Refactor Asset Handling

ביצעתי שינוי מקיף (Refactor) באופן שבו המערכת מנהלת נכסים (תמונות וסאונד) ומשייכת אותם למילים.

## שינויים שבוצעו

### 1. ניהול נכסים דינמי

- נוצר קובץ `available-assets.json` המכיל רשימה של כל הקבצים הקיימים במערכת.
- עודכן `src/lib/services/assets.ts` לטעון קובץ זה ולבדוק קיום קבצים בזמן אמת.
- נוספו פונקציות עזר:
  - `getCardImageUrl(cardId)`: מחזירה את כתובת התמונה לפי ה-ID של הכרטיס (או placeholder אם לא קיים).
  - `getCardAudioUrl(cardId)`: מחזירה את כתובת הסאונד (wav/mp3) אם קיימת.

### 2. ניקוי נתונים (`data clean-up`)

- **`src/lib/types.ts`**: הוסרו השדות `imageUrl` ו-`audioUrl` מהממשק `Card`. כעת הכרטיס מכיל רק `id` ו-`word`.
- **`src/lib/data/words.ts`**: הוסרו כל ההגדרות הישירות של `imageUrl: getAssetUrl(...)`. הקובץ כעת נקי ורזה יותר.

### 3. עדכון רכיבים ושירותים

- **`image-helpers.ts` & `sound.ts`**: עודכנו להשתמש בפונקציות החדשות מ-`assets.ts`.
- **`sound.ts`**: נוספה יכולת לנגן קבצי אודיו (`playAudio`), עם Fallback ל-TTS אם אין קובץ הקלטה זמין.
- **רכיבי UI (`GameContainer`, `Select`, `Admin`)**: עודכנו להשתמש ב-`getCardImageUrl(card.id)` במקום לגשת לשדה שאינו קיים עוד.
- **`shelvesStore.svelte.ts`**: עודכן להתאים לשינויי הטיפוסים (הוסרה תמיכה בהגדרת URL ידנית לכרטיס, המערכת מסתמכת על ID).

## אימות

- הורצה בדיקת `npm run check` שהסתיימה ללא שגיאות (0 errors).
- המערכת כעת יציבה ומסתמכת על קונבנציית שמות (Convention over Configuration) - קובץ התמונה והסאונד חייבים להיות בעלי אותו שם כמו ה-ID של הכרטיס.

## הוראות למשתמש

- אם ברצונך להוסיף כרטיס חדש דרך ה-Admin, יש לוודא שקובץ התמונה והסאונד המתאימים נמצאים בתיקייה המתאימה בשרת/R2 עם השם התואם ל-ID שנוצר (או ID ידני אם יתאפשר בעתיד).

## 10/12/2025 - ניקוי וארגון נכסים (Refactor)

### שיפור קוד (Refactoring)

- **VirtualKeyboard**: החלפת inline SVG של כפתור המחיקה בשימוש בקובץ נכס חיצוני (`backspace.svg`) לשיפור הקריאות.

### תשתית (Infrastructure)

- **.gitignore**: הוספת התעלמות מקבצי וידאו מקומיים (`static/videos/*`) להקטנת ה-Repo.

## 10/12/2025 - אינטגרציה של הגדרות Booster

### שיפורים ושילוב מערכת (Integration)

- שולבו הגדרות `learn-booster-kit` ישירות בתוך רכיב `SettingsControls.svelte`.
- הוסר התלות ברכיב `SettingsForm` המוטמע, לטובת חווית משתמש אחידה עם שאר ממשק ההגדרות.
- נוספו כל הפקדים הנדרשים לניהול בוסטר:
  - הפעלה/כיבוי ראשי עם אתחול שירות.
  - לולאה אוטומטית.
  - בחירת סוג פרס (וידאו/אפליקציה/אתר).
  - הגדרת תורות לחיזוק ומשך זמן.
  - הגדרות ספציפיות לכל סוג חיזוק (בחירת אפליקציה מ-Fully Kiosk, תיקיית דרייב, כתובת אתר).
- תוקנו בעיות ייבוא בחבילת `learn-booster-kit` (חשיפת `getAppsList` ו-`isFullyKiosk`).
- טופלו בעיות נגישות (A11y) בתוויות הטפסים החדשים.

### קבצים ששונו

- `apps/wordys-game/src/lib/components/admin/SettingsControls.svelte` - שכתוב מלא לשילוב ההגדרות.
- `packages/learn-booster-kit/src/index.ts` - ייצוא פונקציות עזר.

## 2025-12-06 22:30

### יצירת תמונות חסרות וסנכרון ענן (Partial Image Gen & Cloud Sync)

תהליך מובנה ליצירת התמונות החסרות במשחק באמצעות AI, וסנכרון הנכסים לאחסון בענן (R2).

#### מה בוצע?

**1. יצירת תמונות (Image Generation)**

- **גישה מדורגת**: עבודה בשלבים (Stages) לניהול העומס והמכסות.
- **שלב 1 (הושלם)**: אוכל ושתייה (Meals & Drinks) - נוצרו 11 תמונות חדשות (`omelet`, `cheese`, `schnitzel`...).
- **שלב 2 (חלקי)**: אנשים (People) - נוצרו כל בני המשפחה (`dad`, `mom`...) וחלק מהדמויות (`boy`, `girl`, `friend_m`). התהליך נעצר עקב מגבלת מכסות (Quota).
- **אחידות ויזואלית**: פרומפטים מותאמים לשמירה על סגנון אחיד (Flat illustration, isolated).

**2. ניהול נכסים וקוד**

- **Assets Update**: הקבצים החדשים נשמרו ב-`wordys-assets-source/cards`.
- **Code Update**: קובץ `words.ts` עודכן לקשר לתמונות החדשות במקום ל-Placeholder.
- **R2 Sync**: הורץ סנכרון (`npm run sync:assets`) שהעלה 21 קבצים חדשים ל-Cloudflare R2 Bucket.

**3. תיעוד**

- נוצר מסמך `docs/ND.md` לריכוז הפרומפטים ומעקב אחר הסטטוס של כל תמונה.

---

## 2025-12-06 20:30

### גרסה v0.7 - אופטימיזציית תצוגה וגמישות (Responsive Layout)

שדרוג מקיף למנוע התצוגה של המשחק (`GameContainer` ו-`WordDisplay`) כדי להבטיח ניצול מקסימלי של שטח המסך בכל מכשיר ובכל אוריינטציה (Portrait/Landscape).

#### מה בוצע?

**1. לוגיקת עימוד חכמה (Smart Layout Logic)**

- **גמישות מלאה (Flexbox Fluidity)**: מעבר מגדלים קבועים (`w-48`) ושימוש ב-Percent-based Layout ו-`flex-grow` כדי שהאלמנטים ימלאו את כל השטח הפנוי.
- **התאמה לאוריינטציה**:
  - **Portrait**: התמונה מקבלת את מקסימום הגובה האפשרי, והמילה מתחתיה בגודל אופטימלי.
  - **Landscape**: חלוקה אופקית (Side-by-side) שבה אזור השליטה (מילה + מקלדת) מקבל עדיפות (`flex-[1.5]`), והתמונה ממלאת את השארית.
- **שמירה על פרופורציות (Aspect Ratio)**:
  - שימוש ב-`aspect-[5/7]` לכרטיסי האותיות כדי למנוע עיוות.
  - שימוש ב-`aspect-[5/7]` לכרטיסי האותיות כדי למנוע עיוות.
  - **Container Queries**: שימוש ב-`cqw` לקביעת גודל פונט וכרטיס, מה שמאפשר לאלמנטים לגדול ללא "תקרה" מלאכותית (`clamp(..., ..., 150px)`) בהתאם לשטח המיכל.

**2. תיעוד וקריאות**

- הוספת הערות בעברית (`{/* ... */}`) בתוך ה-Markup של Svelte להסבר על הבחירות העיצוביות ומחלקות ה-Tailwind המורכבות.

**3. אימות (Verification)**

- בוצעה בדיקה מקיפה בדפדפן (Browser Subagent) במצבי קיצון:
  - **Portrait (375x812)**: תצוגה אנכית ברורה. ![Portrait Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/portrait_mode_1765045508435.png)
  - **Landscape (812x375)**: תצוגה אופקית מנוצלת היטב. ![Landscape Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/landscape_mode_1765045509150.png)
  - **Maximized View**: בדיקת Container Queries - הכרטיסים גדלים משמעותית כשיש שטח. ![Maximized Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/maximized_view_1765046429758.png)
  - **Dynamic Scaling Verification**:
    - **Small (375x812)**: ![Small Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/small_375x812_1765046530082.png)
    - **Medium (768x1024)**: ![Medium Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/medium_768x1024_1765046537725.png)
    - **Large (1920x1080)**: ![Large Check](file:///D:/Users/User/.gemini/antigravity/brain/29b2f1ff-8926-4dc5-9ab0-4cf1a4f9467a/large_1920x1080_1765046544972.png)

---

## 2025-12-06 05:30

### תיקון אזהרות (Maintenance)

בוצע תיקון של אזהרות `svelte-check` לניקוי הקוד ושיפור הנגישות.

#### מה בוצע?

- **SettingsControls**: תיקון תגיות `span` שהיו `self-closing` (מה שגרם לאזהרת HTML תקין).
- **Admin Shelves**: החלפת השימוש ב-attribute `autofocus` (שגורם לאזהרת נגישות) ב-Action ייעודי `use:focus` שמבצע את הפוקוס בצורה תקינה.
- **Verification**: הרצת `bun run check` עברה ללא שגיאות או אזהרות.

## 2025-12-06 05:20

### הושלמה גרסה v0.6 - מעבר ל-Cloudflare R2 וניהול נכסים חכם

שדרוג משמעותי לתשתית הנכסים (תמונות וסאונד) כדי לשפר ביצועים, להקל על ה-Repository, ולאפשר ניהול נוח יותר בעתיד.

#### מה בוצע?

**1. אחסון בענן (Cloud Infrastructure)**

- **Cloudflare R2**: כל התמונות והסאונד הועברו לאחסון ב-bucket יעודי (`wordys-game-assets`).
- **Custom Domain**: הנכסים מוגשים דרך דומיין מותאם (`static.wordys-game.tzlev.ovh`) לביצועים מיטביים.

**2. ניהול נכסים מקומי (Local Workflow)**

- **תיקיית מקור**: נוצרה תיקייה `wordys-assets-source` (מחוץ לגיט) לניהול קבצי המקור (`cards`, `ui_sounds`, `audio`).
- **סנכרון חכם (Smart Sync)**: פותח סקריפט (`npm run sync:assets`) המשתמש ב-MD5 Hashing כדי להעלות רק קבצים חדשים או ששונו, וחוסך זמן ורוחב פס.
- **ניקיון**: הוסרו התיקיות `static/images` ו-`static/sounds` מהפרויקט כדי להקטין את גודל ה-Repo.

**3. קוד ואבסטרקציה**

- **`assets.ts`**: נוצר שירות מרכזי לניהול כתובות נכסים (`getAssetUrl`), המאפשר גמישות (למשל, החלפת ספק אחסון בעתיד) ומונע שבירת קישורים.
- **תיקון נתיבים**: כל הרכיבים (`ImageDisplay`, `words.ts`, `sound.ts`) עודכנו להשתמש בשירות החדש.

**4. שיפורי רספונסיביות (CSS & Layout)**

- **גדלים מותאמים (Tuned Sizes)**: המעבר לשימוש ב-Classes מדוייקים (`w-20` במובייל) המבטיחים ש-4 כרטיסים ייכנסו בשורה אחת במסך סטנדרטי.
- **לוגיקת Aspect Ratio**: פריסת המשחק מתאימה את עצמה אוטומטית לפי היחס בין הרוחב לגובה של המסך (ולא רק לפי סוג המכשיר).
  - **מצב רגיל (Portrait)**: המקלדת סגורה? המסך גבוה? -> פריסה אנכית.
  - **מצב דחוס (Landscape/Keyboard Open)**: היחס גדל -> פריסה אופקית.
  - **גודל תמונה דינמי**: במצב אופקי, התמונה גדלה בהתאם לגודל המסך (`md:w-72`, `lg:w-96`) כדי לנצל את השטח הריק בדסקטופ, אך נשארת קטנה (`w-48`) במובייל כדי לא להסתיר את המקלדת.

---

## 2025-12-06 02:40

### הושלמה גרסה v0.5 - שיפורי ממשק, טיפוגרפיה ואייקונים

בוצע שדרוג משמעותי לממשק המשתמש, כולל מעבר לפונט Rubik, שיפור קריאות הכרטיסים והוספת אייקון ייעודי למקש רווח.

#### מה בוצע?

**1. טיפוגרפיה ועיצוב (Typography & Design)**

- **פונט Rubik**: הוטמע הפונט `Rubik` (מ-Google Fonts) כפונט הראשי של האפליקציה למראה מודרני וקריא יותר בעברית.
- **משקלי פונט**: הופחתו משקלי הפונט (מ-Black ל-Bold/Semibold) בכרטיסים ובכותרות לשיפור הקריאות.
- **ריווח**: הוגדלו המרווחים בין האותיות והכרטיסים (`gap`) למניעת צפיפות.

**2. רכיב הצגת המילה (WordDisplay)**

- **גלישת מילים חכמה**: הטמעת לוגיקה שמונעת שבירת מילים באמצע שורה (Wrap by word).
- **גודל דינמי**: התאמת גודל האותיות באופן דינמי (קטן יותר למילים ארוכות מ-5 תווים) כדי להבטיח התאמה לרוחב המסך.
- **שיפורים למובייל**: הגדלת כרטיסי האותיות במצב Portrait לנוחות מקסימלית.

**3. שיפורי UI נוספים (Additional UI Improvements)**

- **צבעוניות**: הוגדרה פלטת צבעים ייחודית לכל קטגוריה (כתום לאוכל, סגול לאנשים וכו') לשיפור ההתמצאות והחוויה הוויזואלית.
- **תצוגת תמונות**: כל התמונות המוקטנות (Thumbnails) מיושרות כעת לחלק העליון (`object-top`) כדי להציג את נושא התמונה בצורה ברורה יותר.
- **אייקון מקש רווח**: עיצוב וקטורי (`space-key.svg`) למקש הרווח לשיפור הניגודיות.

**4. מקלדת וירטואלית (Virtual Keyboard)**

- נוסף רכיב `VirtualKeyboard.svelte` המממש מקלדת עברית מלאה.

**5. תיקונים (Fixes)**

- **קישור הגדרות**: הכפתור "חזרה למשחק" מההגדרות כעת מחזיר למסך ממנו הגעת.
- **נקה בחירה**: תוקן באג שמנע ניקוי בחירה במסך בחירת הכרטיסים.
- **פריסת לוח**: שיפור ניצול שטח המסך (`max-w-[95vw]`) במסכים רחבים.

**6. תשתית ותהליכי עבודה (Infrastructure & Workflow)**

- **מסמך חוקים**: שופר ופורט מסמך החוקים של הפרויקט (כולל נהלי טרמינל וגיט).
- **Workflow**: עודכן תהליך הקומיט (`/commit`) לאכיפת בדיקות תקינות ומניעת שרשור פקודות.
- **README**: עודכן קישור למסמך החוקים.

---

## 2025-12-05 01:55

### הושלמה גרסה v0.4 - ממשק ניהול ופריסה לענן

המשחק כעת כולל ממשק ניהול מלא וזמין אונליין!

**Live URL**: [https://wordys-game.pages.dev](https://wordys-game.pages.dev) 🚀

#### מה בוצע?

**1. ממשק ניהול (Admin Interface)**

- **כתובת**: `/admin` (מוגן ע"י `AdminGate` - מקצב הקשות).
- **ניהול מילים**: הוספה (כולל העלאת תמונה), מחיקה ואיפוס.
- **הגדרות**: שליטה מלאה על הגדרות המשחק מתוך הממשק.
- **ארכיטקטורה**: חלוקה ל-Sub-routes (`/admin/words`, `/admin/settings`) עם Layout משותף.

**2. פריסה (Deployment)**

- המשחק נפרס ל-**Cloudflare Pages**.
- שימוש ב-`adapter-cloudflare` לביצועים מקסימליים.
- תהליך CI/CD אוטומטי מול GitHub.

**3. תיקונים (Fixes)**

- **תצוגת טאבלט**: תוקנה בעיית חיתוך הממשק במסכים קטנים/בינוניים ע"י הוספת גלילה (`overflow-y-auto`) והקטנת מרווחים.
- **מצב מאוזן (Landscape)**: הוספת תמיכה בתצוגה רוחבית (תמונה לצד המילים) כדי למנוע גלילה ולנצל את המסך בצורה מיטבית.
  ![Landscape Layout Fix](file:///D:/Users/User/.gemini/antigravity/brain/a45cad25-fcba-4ad6-97d3-dc044545ba79/landscape_layout_fix_check_1764893821981.png)
- **טעינת גרסה**: מעבר לטעינת `package.json` בצד השרת (`+layout.server.ts`) כדי למנוע שגיאות Vite.

---

## 2025-12-04 23:51

### הושלמה גרסה v0.2 - סאונד, הגדרות וליטוש

הוספנו שכבות של משוב, סאונד והתאמה אישית למשחק.

#### מה בוצע?

**1. סאונד ומשוב (Audio & Feedback)**

- **הקראת מילים (TTS)**: שימוש ב-Web Speech API להקראת המילה בעברית.
- **אפקטים קוליים**:
  - צליל הצלחה (`success.mp3`) בעת השלמת מילה.
  - צליל שגיאה (`error.wav`) בעת הקלדת אות שגויה.
- **רצף הצלחה משופר**: סאונד הצלחה -> הקראת המילה -> "כל הכבוד!" -> השהיה -> מילה הבאה.

**2. מערכת הגדרות (Settings System)**

- **כפתור הגדרות**: גישה מהירה להגדרות המשחק (אייקון גלגל שיניים).
- **אפשרויות התאמה אישית**:
  - **הצג מילה**: אפשרות להסתיר את המילה הכתובה לאתגר זיכרון.
  - **הדגשת אות**: חיווי ויזואלי לאות הנוכחית.
  - **חיווי שגיאה**: אפשרות לכיבוי הרעידה והצליל.
- **שמירה**: ההגדרות נשמרות בדפדפן (LocalStorage).

**3. שיפורים ופוליש (Polish)**

- **אנימציות**: הילה מהבהבת (Pulse) סביב האות הנוכחית (רק הצל, ללא שינוי גודל).
- **חיווי שגיאה מדויק**: רעידה וצליל בכל הקשה שגויה (אך לא במחיקה/תיקון).
- **WordDisplay**: עיצוב חדש עם תיבות לכל אות.

#### צעדים הבאים (Future)

- ממשק ניהול להוספת מילים ותמונות (`/admin`).
- הפיכה ל-PWA (אפליקציה לאופליין).

---

## 2025-12-04 20:45

### הושלמה גרסה ראשונית (v0.1)

השלמנו את הגרסה הראשונית של המשחק **Wordy's**! 🎉
המשחק מותאם לתלמידי חינוך מיוחד, עם עיצוב נקי, ברור ומחזק.

#### מה בוצע?

**1. תשתית ועיצוב**

- הוקם פרויקט **SvelteKit** עם **Tailwind CSS**.
- עיצוב **Distraction-free**: נקי, עם פוקוס על המשימה.
- שימוש ב-**Svelte 5 Runes** לניהול מצב יעיל.

**2. רכיבי המשחק**

- **ImageDisplay**: מציג את תמונת האובייקט עם מסגרת ואפקט עדין.
- **WordDisplay**: מציג את המילה באותיות גדולות וברורות.
- **TypingInput**:
  - תיבת קלט גדולה ומרכזית.
  - **בדיקה מיידית**: חיווי שגיאה (רעידה וצבע אדום) ברגע שיש טעות באות.
  - מונע התקדמות אם יש שגיאה (המשתמש רואה את הטעות וצריך לתקן).
  - **שיפורים**: פוקוס אוטומטי ושגיאה מתמשכת עד לתיקון.
- **Feedback**: חיווי הצלחה בולט ("כל הכבוד!") עם אנימציה בסיום מילה.
- **GameContainer**: מנהל את רצף המילים והמעבר ביניהן.

**3. תוכן (Mock Data)**

- מאגר מילים ראשוני (כלב, חתול, בית, כדור, פרח) עם תמונות (Placeholders).

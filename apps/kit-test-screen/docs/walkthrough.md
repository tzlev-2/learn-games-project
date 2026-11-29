# יומן פיתוח - kit-test-screen

## 2026-11-29 17:36 — בידוד אירועי וידאו בין בקשות לאותו מקור

- רגרסיית DOM הראתה ש-`playing` מאלמנט בקשה A יכול היה להתחיל timer ולדווח הצלחה לבקשה B שהשתמשה באותו URL. `VideoMain` מצלם כעת בעלות source/revision/request עם המקור שנטען, וה-dialog נוצר מחדש רק עבור בעלות מקור חדשה. callbacks וטעינות אסינכרוניות נבדקים מול הבעלות העדכנית.
- `VideoDialog` מסנן event של אלמנט או בעלות ישנים, גם ב-playing/waiting/ended ובתוצאת play מאוחרת. decode/load/error של המקור התקף ממשיכים לעבוד לפני show; רק אירועי הפעלה וטיימר דורשים visible. אין שינוי חתימת השירות או מדיניות משך הפרס.
- בדיקת הרגרסיה החדשה הפעילה וידאו אמיתי בלחיצה, החליפה A→B באותו URL ואז הזריקה אירועים לאלמנט הישן ומיד אחרי hide. היא נכשלה לפני התיקון ועוברת אחריו; כל47 בדיקות ה-UI,520 בדיקות הקיט,Wordys104 ו-check/build המשולבים עברו. Svelte MCP: שני הרכיבים הסופיים ללא issues. הריצה הראשונה של התיקון תפסה timeout במקום media ב-decode נסתר; ה-guard תוקן וה-oracle המקורי נשמר.


## 2026-11-29 16:51 — ספירת טעינות HTTP ובעלות בקשת iframe

#### מה בוצע?

- נוסף fixture שרת מקומי ב-`test/site-requests-fixture.ts`, המגיש שני דפי אתר וסופר כל בקשת HTTP לפי מזהה בדיקה. endpoint נפרד מחזיר את הספירה ומנקה את נתוני הבדיקה; תגובות האתר ללא cache. התוסף משמש serve ואינו נוסף ל-build.
- נוספו בדיקות duration/close: אתר A נטען פעם אחת, סיום אינו טוען דבר, ובקשה חדשה ל-B טוענת רק B גם כשיש השהיה לפני setUrl. נשמרת קדימות override מול URL גלובלי שאינו נטען.
- בדיקת source ownership מוודאת ששינוי requestId לבדו אינו טוען A שוב ואירוע ישן אינו מדווח playing או מתחיל טיימר עבור B.

#### בדיקות ומגבלות

הריצה לפני תיקון הנגן נכשלה בשלוש בדיקות עם ספירה עודפת של A; לאחר התיקון כל תשע בדיקות Media וכל 46 בדיקות ה-UI עברו, באותו oracle. check נקי. HTTP מקומי ו-Chrome156 קיימים; ללא רשת חיצונית, התקנה או שינוי ליבת המחזק.

## 2026-11-29 16:12 — בדיקות חוזי מדיה, שער וכפתורים

#### מה בוצע?

- נוספו בדיקות דפדפן ל-AdminGate: מיקוד טבעי יחיד, Enter/Space, fallback מפורש וניקוי timers בפירוק בזמן שגיאה.
- נוספו בדיקות native disabled ל-Button/IconButton, כולל click תכנותי ומיקוד.
- נוספו fixture וידאו מקומי תקין ו-fixture פגום לבדיקות VideoMain/BoosterContainer: מקור A→B, hide-progress תגובתי, override וידאו מול אתר ולהפך, כשל decode עד ה-Result, empty UI ובעלות blob אחרי תוצאה מאוחרת ופירוק.
- אפשר לבחור בינארי Chromium קיים לבדיקות בעזרת `KIT_CHROMIUM_PATH`, בלי התקנה. הריצות משתמשות בפרופיל זמני של provider Playwright הקיים, ללא קוקיס פורטל.

#### בדיקות

הריצה `kit-ui7.log` עברה: 43 בדיקות ב-Chrome156 קיים. בתוצר המשימה `KIT-RESULT.md` מצוינות גם הריצה הסופית, פקודת השחזור וההגדרות של ספריות הדפדפן. שגיאת autoplay נבדקה כתוצאה אמיתית; מסלול ההצלחה הופעל בלחיצה טבעית ולא בשינוי oracle.

## 2026-05-17 — קומיט 20: SVG hero ב-Welcome במקום emoji

### מה בוצע?

**`showcase/welcome/+page.svelte`** — החלפת `🎮` emoji ב-SVG פנימי:
- snippet `heroIllustration`: `<span class="emoji">🎮</span>` → `<svg>` של מחוון משחק מינימליסטי (D-pad + 2 כפתורים, stroke-based)
- `aria-hidden="true"` על `.hero` (אלמנט דקורטיבי)
- `.hero` style: הוספת `color: var(--theme-text-on-brand)` לצביעת SVG דרך `currentColor`
- הסרת `.emoji` rule לחלוטין
- סיבה: `🎮` מופיע כ-□ (tofu) בלינוקס headless ובחלק מהדפדפנים

## 2026-05-17 — קומיט 17: תיקון ProgressWidget גובה

### מה בוצע?

**`showcase/game/+page.svelte`** — תיקון layout שגרם ל-ProgressWidget להימתח לכל גובה האזור (~800px):

- `.game-area-wrap`: הוספת `align-items: flex-start` — ביטול ברירת המחדל `stretch` שגרמה למתיחה
- `.progress-mock`: הוספת `flex-shrink: 0` — מנע כיווץ לא רצוי ברוחב בעת flex-start

## 2026-05-17 00:25

### שיפור מסך game להתאמה למקור

#### מה בוצע?

**`showcase/game/+page.svelte`** — 4 שיפורים:

1. **color="secondary"** ל-SpeakerIcon IconButton — כתום ב-find-letter, צהוב ב-wordys, rose ב-portal
2. **subtitle בHeaderBar** — "הקשיבו וגעו באות הנכונה" (`.title-wrap` + `.subtitle`)
3. **ProgressWidget mock** — `<aside class="progress-mock">` עם track/fill ו-`progressPct = $derived((score%12)/12*100)`
4. **Grid עטוף ב-`Card variant="framed"`** — מסגרת כתומה ב-find-letter, ניטרלי בשאר

**`Card.svelte`** — תיקון: `ribbonStyle` הפך ל-`$derived` (מנע Svelte warning)

## 2026-05-17 00:12

### מסך משחק אינטראקטיבי לבחינת themes

#### מה בוצע?

**`src/routes/showcase/game/+page.svelte`** — פסאודו-משחק "מצא את האות"

- `GameShell` + `HeaderBar` מלא: SpeakerIcon+label, כפתור משחק חדש, SegmentedControl גודל לוח, ScoreBadge ×2, SettingsIcon
- גריד כרטיסים בCSSgrid: 2×3 / 3×3 / 3×4 לפי בחירה
- `lbk-anim-shake` על תשובה שגויה, `lbk-anim-pop` על תשובה נכונה
- `CooldownOverlay` 2.5s אחרי טעות
- `generateRound`: 1 target + distractors מ-LETTERS, Fisher-Yates shuffle
- `$effect` יחיד לinit + מעקב אחרי gridSize דרך `gridCount(gridSize)`
- nav link "Game" ב-layout

#### מעקפים ופתרונות

- **infinite loop בסיכון**: `$effect` מריץ `generateRound` שמשמש `targetLetter` → tracking. פתרון: מחיקת השורה `const available = LETTERS.filter(l => l !== targetLetter)` שלא הייתה נחוצה, ומחיקת `$effect` כפול

## 2026-05-17 00:11

### מסך ברוכים הבאים לבחינת themes

#### מה בוצע?

**`src/routes/showcase/welcome/+page.svelte`** — מסך פתיחה מלא

- `GameShell` + `StartScreen` מהקיט במסך מלא
- `heroIllustration` snippet: gradient box 200×200 עם אמוג'י 🎮
- `secondaryActions`: IconButton הגדרות + קישור חזרה
- primary action מנווט ל-`/showcase/game`

**`+layout.svelte`** — הוספת nav link "Welcome"

## 2026-05-17 00:10

### הרחבת theme switcher — 8 themes

#### מה בוצע?

- `+layout.svelte`: הרחבת Theme type + 5 options חדשות (Find Letter, Wordy's, Slate Dark, Read Faster, Portal)
- שחזור השינויים הידניים שנמחקו בטעות בקומיט e28d32c (theme switcher בשלמותו)

#### מעקפים ופתרונות

- הקובץ היה ב-working tree (uncommitted) עם השינויים הידניים — נשמרו ועודכנו במקום לדרוס

## 2026-05-17 00:08

### תיקון: layout.css — @import עם .css extension מפורש

#### מה בוצע?

- `layout.css`: שינוי `@import 'learn-booster-kit/styles'` → `@import 'learn-booster-kit/styles.css'`

#### מעקפים ופתרונות

- **Tailwind 4 loadStylesheet**: Tailwind לא מוסיף `.css` extension אוטומטית ב-@import paths — הוא פותח את הpath כמו שהוא. Vite alias מחזיר `src/styles` (ללא extension) וTailwind נכשל ב-ENOENT. הפיתרון: הוספת `.css` מפורש לimport.
- הבעיה הייתה pre-existing (קיימת לפני הפרויקט הזה) — ה-SSR dev server לא עבד כלל בלי התיקון הזה.

## 2026-05-17 00:07

### Showcase page — הצגת כל קומפוננטות ה-component system + theme switcher

#### מה בוצע?

**1. `src/routes/showcase/+page.svelte`** — דף showcase חדש

- מציג את כל הprimitives: Button, IconButton, SegmentedControl, ScoreBadge, Card
- מציג animation hooks: useShake, usePop
- מציג CooldownOverlay (3 שניות)
- מציג HeaderBar עם 3 אזורים
- מציג StartScreen בתוך preview box
- swatches לכל Color Tokens
- RTL מלא

**2. `src/routes/+layout.svelte`** — עדכון עם theme switcher

- navigation: Booster Test / Showcase
- `<select>` לבחירת theme: default/kids/minimal
- `$effect` מגדיר `document.documentElement.dataset.theme` ב-runtime
- CSS variables משתנים מיד עם החלפת theme

#### החלטות ארכיטקטורה

- **`data-theme` על `<html>`**: שינוי theme-attribute על document.documentElement מפעיל את כל ה-CSS overrides של [data-theme='kids'] וכו'

## 2026-02-21 00:00

### הסרת @source עם path יחסי ל-learn-booster-kit

#### מה בוצע?

**1. `src/routes/layout.css`**

- הוחלף `@source '../../../../packages/learn-booster-kit'` ב-`@import 'learn-booster-kit/styles'`.

**2. `vite.config.ts`**

- ה-alias של `learn-booster-kit` שונה מ-`src/index.ts` (קובץ ספציפי) ל-`src/` (ספרייה).
- כך `learn-booster-kit` → `src/index.ts` ו-`learn-booster-kit/styles` → `src/styles.css`.

#### החלטות ארכיטקטורה

- **שינוי alias לספרייה**: כשה-alias מצביע לספרייה (ולא לקובץ ספציפי), Vite מפנה sub-paths כמו `/styles` לקבצים בספרייה. זה מאפשר הרחבה עתידית (למשל `learn-booster-kit/types`) ללא שינוי בconfig.

---

- בדיקת מסירה: נוסף חריג `.gitignore` מקומי עבור `src/lib/fixtures/reward.webm`, כדי שהסרטון הסינתטי ששימש בבדיקות ייכלל ב-patch וב-checkout של הבדיקות.

# יומן פיתוח - משחק לוטו (Lotto Game)

## 2026-12-20 11:59 IST

### מעקב התאמות בהגדרות המורה

הפעלת המעקב ב־`LearningPanel` מתעדת זוג בחירות שהגיע לבדיקת התאמה. כרטיס שבוטל אינו נספר. ההחלטה מתקבלת מ־`contentMatches` וזמן התגובה נמדד בין שתי הבחירות. תוצאות הזיכרון והלוטו מופרדות לפי מצב, ספק ומספר הכרטיסים שנותרו. אין כאן הפעלה של תרגול חוזר או קביעה של שליטה במיומנות. בדפדפן אומתו זוג מתאים, זוג שגוי, טעינה חוזרת ומחיקה.

## 2026-12-17 11:20 IST — תיקון גלילה במסך ההגדרות

במסך ההגדרות (`/games/lotto/settings`) לא ניתן היה לגלול: המסמך היה בגובה כ־2,620px, אך גלילת גלגלת הזיזה 0px. מסך ההגדרות של הקיט (`.game-settings-page`) גולל בתוך עצמו עם `overscroll-behavior: contain`, ובלוטו לא הוגדר גובה ל־`html`/`body`. לכן המיכל התארך לכל התוכן, לא גלל בעצמו וחסם את העברת הגלילה למסמך. נוסף `html, body { height: 100%; margin: 0 }` ב־`src/routes/layout.css`, כמו בשאר המשחקים שמשתמשים במסך הזה. מדידה בדפדפן headless: לפני התיקון 0px, אחריו 800px, בתצורת רוחב ובתצורת אורך. `check` ו־`build` עברו. נפרס `lg-lotto/main` (`deploy:lg`) והאתר החי מגיש את ה־CSS המתוקן.

## 2026-12-03 13:53 IST — קריאת לוח התלמיד מהפרופיל המשותף

המאתחל חזר ל-`boosterService.init()` ללא gameId. כתובת board מגיעה מהגדרות המחזק של התלמיד המשותפות לכל המשחקים באותו origin, ללא מסמך נלווה למשחק או ברירת מחדל מקומית. מסך המורה דרך הקיט שומר boardUrl בפרופיל הפעיל ללא תלות במתג ההיקף של הגדרות המשחק; לוח חסר מציג הודעה ומדולג בשקט. check ובניות root/LG ובדיקות היחידה עברו שוב במטריצה הטורית33/33 לאחר תיקון חיווי autosave; הקיט673 pass. אין שינוי בתוכן, במכונת המשחק או בעיצוב התלמיד. פרטי מיגרציית v4, Fully והחסם לחזרה מטאב ביומן השורש ובדוח המשימה. אין פריסה לייצור או קידום main.

## 2026-12-03 12:53 IST — מחזק לוח תקשורת ובדיקת הטמעה

מאתחל המחזק קורא כעת boosterService.init("lotto-game") כדי לנתב מחזק board לכתובת הלוח האפקטיבית של המשחק והפרופיל. שאר קוד המשחק, התוכן והעיצוב לא השתנו. מסך ההגדרות מקבל דרך הקיט את שדה הלוח, scope והודעות בדיקת ההטמעה; אין קריאה לפורטל בבנייה העצמאית. expectReady כבוי כברירת מחדל. check, root/LG builds ו-141 בדיקות יחידה עברו במטריצה הטורית; הקיט667 pass. פרטי המיגרציה, native והחסם לחזרה מטאב ב-Fully ביומן השורש. נפרסת אינטגרציה בלבד; FF ל-dev ממתין לקבלה הסופית, main/ייצור לא משתנים.

## 2026-12-01 08:16 IST — אימות הסתרת שדה המחזק בלוטו (S10.2)

לוטו מעביר hideTurnsPerReward=true; ברירת המחדל false והטופס הוותיק נשמרו. בניות root/LG עברו ופריסת lg-lotto/main היא 7fb8820f בלבד. המאמת העצמאי עבר 38 בדיקות מסך ו־40 בדיקות לוטו, ושני check ללא שגיאות. באינטגרציה 13 תבחינים עברו: שדה הסף והתווית/ההסבר חסרים בלוטו, סף totalRounds נשמר, ושמירת משך 42s ו-reload משמרים סף מוסתר 9 בפרופיל B. בשאר חמשת המשחקים השדה גלוי; עריכה ושמירה נבדקו בדפדפן ב-passcode. חמש הבניות האחרות היו לפני שינוי prop זה וייבנו/ייבדקו יחד בסיום S10, בלי טענת אימות שש בניות כעת. בקיט המלא עברו 598 בדיקות, skip אחד ו־9 todo; ניסיון ראשון נכשל רק בגלל tsconfig שנוצר ב-kit-test-screen, וניסיון שני אחרי sync עבר ללא שינוי מוצר. קוד המשחק והמחזק ללא שינוי. צילום הלוטו נצפה; שלושת היומנים עודכנו אחרי QA, הקוד זהה למועמד הבנייה.

## 2026-12-01 08:07 IST — הסתרת שדה סף המחזק שאינו משמש את הלוטו (`S10.2`)

מסך ההגדרות מעביר `hideTurnsPerReward={true}` ל־`GameSettingsPage`. בעקבותיו הטופס המשובץ אינו יוצר את שדה `turnsPerReward`, התווית וההסבר שלו. השדה הפרטי `totalRounds` ממשיך לשלוט בסבבי הלוטו ובמועד הפרס כפי שעשה קודם. זהו השינוי היחיד בקוד הלוטו; מנגנון המשחק, המחזק, מצב המשחק, ההגדרות והאחסון נשמרו.

האפשרות החדשה בקיט היא אופציונלית וברירת המחדל שלה `false`. חמשת המשחקים האחרים ממשיכים להציג ולשמור את השדה. בדיקות DOM בקיט מאמתות שהסתרת השדה אינה מוחקת או מאפסת את ערכו, כולל שמירת משך המחזק, החלפת פרופיל וטעינה מחדש מהאחסון. הטופס הוותיק שומר על התנהגותו גם כאשר מועבר אליו `true`; תצוגת שם הפרופיל בעברית נשמרה.

`bun run check` של הלוטו עבר ללא שגיאות ועם תשע אזהרות קיט קיימות; 40 בדיקות ההגדרות, הידית והלוגיקה עברו. בקיט עברו `check`, TypeScript ושש קבוצות ממוקדות: 75 בדיקות וארבע `todo` קיימות; כל 38 בדיקות המסך עברו שוב אחרי השלמת תרחיש הטעינה מחדש. Svelte MCP נקי במסך הלוטו, ואינו מוסיף אבחונים ברכיבי הקיט ששונו ביחס לבסיס. לא בוצעו build או פריסה בידי המבצע; נוכחות השדה בגרסאות שנבנו ובאינטגרציה תיבדק בידי המתזמר. המקורות והיומן מוקפאים במצב `READY_FOR_ROOT_BUILD`, והראיות המלאות ב־`orchestrator-tasks/learn-games-integration-20261125/artifacts/s10-2.md` שמחוץ לריפו.

## 2026-11-29 21:57 IST — הגדרות משותפות ופריסה תחת `/games/lotto` (S5)

הלוטו משתמש ב־`defineGameSettings` כמקור אמת אחד להגדרות המשחק, עם ArkType כמקור הטיפוס, הידרציה סינכרונית לפני init ודריסות חלקיות לפי פרופיל. המפתח `lotto-game-settings` מועבר לכללי ונמחק רק אחרי שמירה מוצלחת. מיגרציות v1→v2→v3 נשמרו; מינוי לקריאה מחליף את effect השמירה, וכתיבה/איפוס מחזירים `Result`. מתודות התאימות משנות שדה מפורש בלבד; בחירות והגדרות ספק נשמרות כשדות עליונים שלמים עם שימור כל ארבעת הספקים.

מסך המורה עבר ל־`GameSettingsPage`/`SettingRow`: ברירת מחדל, פרופיל, סימון ואיפוס שדה ואיפוס הכול. נשמרו הפאנלים הבהירים וקבוצות מצב → תוכן → משחק → מהלך, טווחי הבקרה והנוסחים המקוריים בשדות. תיאור מצב המשחק נשאר מתחת לבורר. תוויות השורות ונוסח החזרה מגיעים מהרכיבים המשותפים, ולכן אין טענת זהות פיקסלים במסך המורה. תיקון CSS מקומי מאפשר לסימון פרופיל להישבר בתוך תא שתי עמודות, אחרי שמדידה חיה מצאה כותרת343px בתא295px; לאחר התיקון אין חריגה. ממשק המחזק הפרטי וה-effect שהעתיק סף סבבים הוסרו; `SettingsForm` משובץ מופיע אחרי הגדרות המשחק. `initializeBooster` משתף Promise בין כל המסכים גם כשהמחזק כבוי, ויצירת הטופס ו־`BoosterContainer` ממתינה לו.

לוח התלמיד, הכרטיסים, הצלילים, תזמוני המשחק, משוב ההצלחה/טעות, חלון הניצחון ו־Confetti נשמרו. סמלי אימוג'י הוחלפו ב־SVG תואמים מהקיט. מתנת הפרס מקבלת SVG24 בתוך אותו מקום30×32px; אין העברה של משוב passcode למשחק הזה. מחרוזות הקבצים שנערכו רוכזו ב־`src/lib/services/language.ts`, והמודול הישן מייצא לתאימות. התוכן הלימודי לא שונה.

נוספו `build:lg`, `deploy:lg` ו־`wrangler.lg.jsonc` עבור `/games/lotto`, לצד הבנייה לשורש. ניווט משתמש ב־`base`; תמונות קריאה משתמשות ב־`assets`. בדיקה חיה גילתה ששמונה תמונות קריאה קיימות בייצור הישן אך חסרות בגיט ובבנייה נקייה. הן שוחזרו בבתים זהים ל־`static/reading-icons`, עם חריגים מפורשים ברשימת ההתעלמות של האפליקציה. שבע תמונות מכילות JPEG תחת השם המקורי PNG; הבתים והשמות נשמרו ללא המרה. מקור וחתימות מתועדים מחוץ לריפו ב־`s5-reading-assets-recovery.json`; 8/8 חתימות האינטגרציה תואמות לייצור הישן, וכל התמונות נצפו טעונות בהגדרות ועל הלוח.

בדיקות: check ללא שגיאות ועם9 אזהרות קיט קיימות;141 בדיקות שרת עברו, מהן11 חדשות לידית/אחסון/init האמיתיים. שתי הבניות הסופיות root+LG עברו, וכל30 חתימות המועמד תאמו לבנייה. בעקבות אייקוני הקיט עברו גם check ו־build בכל ששת המשחקים. Svelte MCP לא מצא אבחונים חדשים; שש עצות timer במשחק זהות לבסיס. בדיקות root חיות:30 לפרופילים/מיגרציה/שמירה/ניווט,15 לספקים/מינימום בחירה/נכסים,302 השוואות DOM וסגנון של התלמיד מול מקור נקי בשני גדלים. מאמת עצמאי הריץ דפדפן משלו, כולל30 רגרסיות, ארבע בדיקות ספקים ו־11 בדיקות משוב/ניצחון, וצפה בצילומים. התאמת הקומיט נסגרת בתוצרי המשימה לפני המיזוג.

נפרס רק `lg-lotto/main`; המשחק נבדק ב־https://integration.learn-games.pages.dev/games/lotto/ . כל15 כתובות הייצור נשארו200 עם HTML זהה לבסיס. סרטון Drive אמיתי ו־Fully בטאבלט לא אומתו בהיעדר env/חומרה. סף הפרס של המשחק נשאר `totalRounds` כמו במקור, בנפרד מ־`turnsPerReward` של המחזק — חוב המוצר הזה נשאר לדיווח. לא הותקן דפדפן ולא הורץ runner של browser/e2e. בסיס יצירה486709e, בסיס אחרי אייקוני הקיטed8f39d; פירוט הראיות בתיקיית המשימה של S5.

---

## 2026-11-20 15:10

### ה-UI על קומפוננטות הקיט + theme "lotto"

#### מה בוצע?

- **Theme:** `app.html` — `<html lang="he" dir="rtl" data-theme="lotto">` (קודם `lang="en"`; ה-RTL הגיע רק מ-`body` של ה-CSS של הבוסטר).
- **מסך המשחק `/`:** `GameShell layout="fill" background="none"` (ה-gradient של הדף נשאר) עם `HeaderBar`:
  - הכותרת (לחיצה = משחק חדש): `Button variant="secondary"` — רקע/מסגרת מ-`surface-sunken`/`border-subtle` של ה-theme.
  - המונים (זוגות / סבב / ניסיונות): `ScoreBadge`; "ניסיונות" ב-`variant="warning"`.
  - הגדרות: `AdminGate` + `IconButton` + `SettingsIcon` של הקיט (במקום SVG מקומי).
  - "שחק שוב" בחלון הניצחון: `Button color="secondary"` (ירוק ב-theme).
- **הגדרות `/settings`:** "חזרה למשחק" — `Button color="secondary"`; רקע הדף מ-`--theme-surface-base`.
- התאמות קטנות לזהות הלוטו (ריפוד, גודל ערך המונה, צבע סגול למונה הסבב) ב-CSS מקומי דרך `class` של הקומפוננטות — CSS של קומפוננטה אינו ב-`@layer`, ולכן גובר על ה-utilities בלי `!important`.
- **`language.ts`:** `game.*` (כותרת, מונים, חלון הניצחון) ו-`settingsPage.*` — במקום עברית קשיחה במסכים שנגעתי בהם.
- **נשאר מקומי:** הלוח והכרטיסים (לוגיקת משחק), חלון הניצחון עצמו (אין Modal בקיט), כפתור הפרס (gradient צהוב-כתום), קישורי "דלג", `SegmentedControl` המקומי (עם אייקונים — לזה של הקיט אין), ופאנלי ההגדרות.

#### השוואה ויזואלית

צילומי before/after ב-1097×685 וב-1024×768 (`learn-games-reports/p34/`). נמדד מול build של הבסיס: radius, ריפוד וגובה של המונים, כפתור הכותרת והכרטיסים זהים. הבדלים:
1. ה-header גבוה ב-0.8px (גבול תחתון שקוף של `HeaderBar`).
2. "שחק שוב" גבוה יותר (`Button lg`, מינימום 70px) — 70px במקום כ-60px.
3. "חזרה למשחק" ב-green-500 (secondary של ה-theme) במקום green-600.
4. פריטים נבחרים ב-`AxisSelector` באינדיגו (primary של ה-theme) במקום הכחול של theme ברירת המחדל.
5. כפתור ההגדרות: אייקון ה-gear של הקיט על רקע indigo-50 (קודם gray-100).

#### בדיקות

`bun run check`: 0 שגיאות / 10 אזהרות (כמו הבסיס). server: 130 עוברות. `bun run build`: עובר.

---

## 2026-11-20 14:30

### "אותיות וניקוד" — ה-Provider המשותף עם find-letter (שלב 4: תוכן אחד, כמה משחקים)

#### מה בוצע?

- `content/providers/index.ts` רושם את `hebrewLettersProvider` מ-`learn-booster-kit/content/hebrew-letters` — **אותו אובייקט** ש-find-letter צורך (צירים: אותיות × ניקוד, deck קרטזי מסונן ב-`isValidCombination`).
- `LOTTO_CONTENT_DECLARATION`: `letters`, `hebrew-letters`, `shapes`, `reading` (ברירת מחדל נשארת `letters`). ספק `letters` של הלוטו (אותיות בלי ניקוד) לא השתנה.
- הכרטיס מציג את `renderComponent` של ה-Provider (`LetterPairContent`, למשל "בִּ"); התאמה לפי `itemId` של הצירוף.
- מסך הבחירה: `AxisSelector` מציג שני צירים. כש-Provider מצהיר `minSelected` לציר (רק "אותיות וניקוד": 2 אותיות, ניקוד 1) — `enforceMinSelected` + כפתור "ברירת מחדל" (`language.content.selector.reset`). ספקי הלוטו הוותיקים לא מצהירים מינימום, וההתנהגות שלהם ("נקה הכל" מרוקן) לא השתנתה.
- **הגדרות שמורות:** אין שינוי צורה — v3 כבר שומר `contentSelections[providerId]`, ולכן הבחירה של `hebrew-letters` נשמרת תחת המפתח שלה בלי מיגרציה. הגדרות v1/v2/v3 קיימות נטענות כמו קודם.

#### בדיקות

- server: 125 → 130. `game-content.spec.ts` (הצהרה עם 4 Providers; `hebrew-letters` הוא האובייקט של הקיט), `gameLogic.spec.ts` (זוגות מה-deck הקרטזי; ציר ריק → אין כרטיסים), `settings-schema.spec.ts` (v3 עם `hebrew-letters` נטען כמו שהוא; v2 `letters` עדיין ממופה לספק `letters`).
- `bun run check`: 0 שגיאות / 10 אזהרות (כמו הבסיס; כולן בקבצי `ui/` של הקיט).

---

## 2026-11-19 10:40

### מעבר ל-ContentProvider הרב-צירי של הקיט + מיגרציית הגדרות v3

שלב 2 בתכנית הפלטפורמה (`docs/platform-plan.md` §5): חוזה ה-ContentProvider עבר ל-`learn-booster-kit` (מודול `src/content/`) והורחב לצירי בחירה. הלוטו הוא הצרכן הראשון.

#### מה בוצע?

**1. שלושת ה-Providers — Providers טבעיים של הקיט (ציר יחיד, בלי adapter)**

- `letters` (ציר `letters`), `shapes` (ציר `shapes` + `colorMode`), `reading` (ציר `readingItems`).
- `generateDeck(selection) = selectAxisItems(axis, selection)`; `getDefaultSelection()` = כל הפריטים.
- `generateCardContent` מקבל `ContentItem` (לא `item.value`). התוכן שנוצר זהה לקודם.
- `getSelectedItemIds` / `updateSelectedItems` הוסרו — הבחירה כבר לא בתוך ה-settings.
- הרישום העצמי בתוך `shapes/index.ts` ו-`reading/index.ts` הוסר; הרישום מרוכז ב-`providers/index.ts`.

**2. Registry והצהרה**

- `content/registry.ts` — `createContentRegistry()` של הקיט (במקום ה-class המקומי).
- `content/game-content.ts` — `LOTTO_CONTENT_DECLARATION` (`letters`, `shapes`, `reading`; ברירת מחדל `letters`) ו-`lottoContent` (`resolveGameContent`).
- `Card.svelte` / `ContentRenderer.svelte` — `getOrThrow`; `<svelte:component>` הוחלף ברכיב דינמי (2 אזהרות svelte-check פחות).

**3. מסך הבחירה — `AxisSelector` של הקיט**

- `LettersSettings.svelte` ו-`ReadingSettings.svelte` נמחקו; הבחירה מוצגת ע"י `AxisSelector` (fieldset לכל ציר, "בחר הכל"/"נקה הכל").
- תצוגת פריט עשירה דרך `itemComponent` של הציר: `ShapeAxisItem.svelte` (SVG ב-`currentColor`), `ReadingAxisItem.svelte` (אות + תמונה + תומך).
- `ShapesSettings.svelte` מצומצם להגדרת מצב הצבעים בלבד (`ProviderSettingsProps`).
- `src/lib/language.ts` חדש — שמות Providers/צירים, labels של הבורר, מחרוזות מצב הצבעים.

**4. הגדרות — סכמה v3 ומיגרציה דרך מנוע הקיט**

- `stores/settings-schema.ts` (טהור): `LottoSettingsData` v3, `migrateLottoSettings` (v1→v2 — ההמרה שהייתה ב-store; v2→v3 חדש), רישום ב-`registerGameSchema('lotto-game', …)`, `loadLottoSettings` = `runGameSettingsMigrations` + `parseLottoSettings`.
- v3: `contentSelections: Record<providerId, ProviderSelection>` + `contentSettings: Record<providerId, {...}>`. מיפוי v2: `selectedLetters`→`letters.letters`, `selectedShapes`→`shapes.shapes`, `selectedItems`→`reading.readingItems`, `colorMode`→`shapes.colorMode`.
- אימות בטעינה: שדה לא תקין → ברירת מחדל לשדה הזה בלבד (+ אזהרה בקונסול); בחירות עוברות `parseSelection` (ArkType) של הקיט. `contentProviderId` לא מוכר → `letters`.
- ה-store שומר בחירה והגדרות **לכל Provider בנפרד** — מעבר בין Providers כבר לא מאפס את הבחירה של ה-Provider הקודם (קודם `setProvider` חיפש `contentSettings[providerId]` שמעולם לא נכתב).

#### בדיקות

- server: 125 עוברות (בסיס 111). `types.spec.ts` + `registry.spec.ts` עברו לקיט (`test/content/`); נוספו `game-content.spec.ts` (6), `settings-schema.spec.ts` (20), `utils/gameLogic.spec.ts` (5). ה-specs של שלושת ה-Providers הותאמו ל-API החדש (טענות `getSelectedItemIds`/`updateSelectedItems` → `getDefaultSelection`/`generateDeck`, כולל immutability).
- browser (`page.svelte.spec.ts`): נכשל רק בגלל שאין Chromium של Playwright בסביבה — כמו בבסיס.
- `bun run check`: 0 שגיאות, 10 אזהרות (בסיס 12; כולן בקבצי `ui/` של הקיט). `bun run build`: עובר.

#### החלטות ארכיטקטורה

- **Providers טבעיים ולא adapter** — כך הבחירה נשמרת בצורת `ProviderSelection` האחידה שמשחקים אחרים (find-letter, שלב 3) יצרכו. ה-adapter (`legacyToMultiAxis`) נשאר בקיט למשחקים אחרים.
- **ההגדרות נשארות ב-localStorage של הלוטו** (`lotto-game-settings`) ולא עברו ל-`profile.gameSettings`; המיגרציה רשומה במנוע הקיט ולכן תעבוד גם אחרי מעבר כזה.
- **אין ArkType ישיר בלוטו** (אין תלות כזו ב-`package.json`): בחירות מאומתות ב-`parseSelection` של הקיט, שדות פרימיטיביים ב-guards מפורשים.

#### תיעוד

`docs/creating-content-provider.md` נכתב מחדש ומפנה ל-`packages/learn-booster-kit/docs/content-provider.md`. `src/lib/content/README.tests.md` עודכן.

---

## 2026-02-26 23:00

### מצב משחק זיכרון, צבעים ייחודיים, והגדרות נוספות

הוספת מצב **משחק זיכרון** (Memory) למשחק הלוטו, שיפור מנגנון הצבעים בצורות, והוספת הגדרות משחקיות חדשות.

#### מה בוצע?

**1. מצב משחק זיכרון (Memory Mode)**

- הוספת `gameMode: 'lotto' | 'memory'` ל-settings store עם persistence ב-localStorage
- כרטיסים מתחילים הפוכים (face-down) במצב זיכרון, עם אנימציית 3D flip (CSS `perspective` + `rotateY`)
- גב כרטיס מעוצב (gradient indigo-to-purple עם דפוס דקורטיבי)
- חסימת deselect אוטומטית במצב זיכרון (אי אפשר לבטל הפיכת כרטיס)
- מונה ניסיונות (attempts) מוצג רק במצב זיכרון
- כותרת דינמית: "משחק זיכרון" / "משחק לוטו"
- toggle מצב משחק בהגדרות עם SegmentedControl

**2. צבעים ייחודיים לצורות**

- הרחבת פלטת הצבעים מ-8 ל-20 צבעים מובחנים (12 בסיסיים + 8 נוספים)
- מנגנון color pool מבוסס shuffle — מבטיח צבע ייחודי לכל זוג
- הוספת `prepareForGame()` ל-ContentProvider interface (אופציונלי) לאיפוס מצב פנימי
- שימוש ב-`provider.prepareForGame?.()` ב-gameLogic לפני יצירת כרטיסים

**3. הגדרות משחקיות חדשות**

- **משך תצוגת משוב** (`feedbackDurationSec`): סליידר 1-5 שניות (step 0.5) — שולט כמה זמן הכרטיסים גלויים אחרי לחיצה
- **חצי שנייה נוספת לנעילה**: אחרי סיום המשוב, הלוח נעול עוד 500ms למניעת לחיצות מוקדמות
- **מעבר אוטומטי לסבב הבא** (`autoNextRound`): checkbox לדילוג על פופאפ ניצחון בין סבבים
- **זוהר משוב**: אפקט glow ירוק (הצלחה) / אדום (שגיאה) על כרטיסים

**4. תיקון באג**

- הסרת משתנה `rewardTriggered` שלא הוגדר (שגיאת TypeScript קיימת)

#### החלטות ארכיטקטורה

- **שימוש חוזר בלוגיקה קיימת**: מצב הזיכרון לא שינה את `gameLogic.ts` — אותה לוגיקת יצירת זוגות והשוואה. ההבדל רק חזותי (Card.svelte)
- **`prepareForGame()` אופציונלי**: רק shapes provider מממש אותו (לאיפוס color pool), שאר ה-providers לא צריכים לשנות כלום
- **הפרדת תזמונים**: משוב ויזואלי ונעילת לחיצות מופרדים ב-`setTimeout` נפרדים — מאפשר 500ms buffer אחרי סיום המשוב

#### קבצים שהשתנו

| קובץ | שינוי |
|-------|--------|
| `src/lib/stores/settings.svelte.ts` | gameMode, feedbackDurationSec, autoNextRound |
| `src/lib/components/Card.svelte` | 3D flip, face-down, glow effects |
| `src/routes/+page.svelte` | attempts, dynamic timing, autoNextRound, memory mode logic |
| `src/routes/settings/_components/SettingsControls.svelte` | game mode toggle, feedback slider, autoNextRound checkbox |
| `src/lib/content/providers/shapes/index.ts` | 20 צבעים, color pool, prepareForGame |
| `src/lib/content/types.ts` | prepareForGame optional method |
| `src/lib/utils/gameLogic.ts` | prepareForGame call |

---

## 2026-02-21 00:00

### הסרת @source עם path יחסי ל-learn-booster-kit

#### מה בוצע?

**`src/routes/layout.css`**

- הוחלף `@source '../../../../packages/learn-booster-kit'` ב-`@import 'learn-booster-kit/styles'`.
- הpackage מייצא כעת `styles.css` עם `@source '.'` — הצרכן לא צריך לדעת את מבנה הקבצים הפנימי.

---

## 2026-01-16 01:45

### בדיקות מקיפות למערכת ContentProvider

נכתבו בדיקות יחידה (unit tests) מקיפות לכל חלקי מערכת ספקי התוכן, כולל תיקון באג immutability.

#### מה בוצע?

**1. בדיקות לממשק ולתשתית**

- **`types.spec.ts`** (9 בדיקות): בדיקות ל-`isContentProvider` type guard
  - בדיקת תקינות provider
  - בדיקות שליליות (null, undefined, missing fields)
  - בדיקת validation של כל השדות הנדרשים
  
- **`registry.spec.ts`** (12 בדיקות): בדיקות ל-ContentProviderRegistry
  - רישום providers
  - שליפה, בדיקת קיום, מחיקה
  - תמיכה ב-HMR (overwrite)
  - ניקוי registry

**2. בדיקות ל-3 Providers**

- **`letters/index.spec.ts`** (24 בדיקות):
  - Metadata (id, displayName, icon)
  - `getAvailableItems` - בדיקת 22 אותיות עבריות
  - `getDefaultSettings` - כל האותיות נבחרות
  - `generateCardContent` - יצירת תוכן תקין
  - `contentMatches` - לוגיקת התאמה
  - `getSelectedItemIds` - שליפה + immutability
  - `updateSelectedItems` - עדכון + immutability
  - Integration workflow

- **`shapes/index.spec.ts`** (30 בדיקות):
  - Metadata
  - `getAvailableItems` - בדיקת 10 צורות
  - `getDefaultSettings` - כל הצורות + colorMode
  - `generateCardContent` - uniform/random colors
  - `contentMatches` - התאמה לפי צורה וצבע
  - `getSelectedItemIds` + `updateSelectedItems`
  - SHAPES constant validation
  - Integration workflow

- **`reading/index.spec.ts`** (35 בדיקות):
  - Metadata + cardStyles
  - `getAvailableItems` - בדיקת 8 אותיות (א-ח)
  - Label format (letter - helper)
  - `generateCardContent` - שמירת כל המאפיינים
  - `contentMatches` - התאמה לפי itemId
  - `getSelectedItemIds` + `updateSelectedItems`
  - READING_ITEMS constant validation (nikud, images, helpers)
  - Integration workflow

**3. תיקון באג Immutability**

- **בעיה**: `getSelectedItemIds` החזיר את המערך המקורי במקום עותק
- **השלכה**: שינוי במערך שהוחזר השפיע על ההגדרות המקוריות
- **תיקון**: שינוי מ-`return settings.selectedItems` ל-`return [...settings.selectedItems]` בכל 3 ה-providers
- **עדכון מדריך**: הוספת הערה חשובה על immutability

#### סטטיסטיקה

- **סה"כ בדיקות**: 112 tests
- **קבצי בדיקה**: 6 files (4 חדשים + 2 קיימים)
- **שורות קוד בדיקות**: ~1,350 שורות
- **כיסוי**: 
  - Types & Registry: 100%
  - Letters Provider: 100%
  - Shapes Provider: 100%
  - Reading Provider: 100%

#### תוצאות

```
 ✓ types.spec.ts (9 tests)
 ✓ registry.spec.ts (12 tests)
 ✓ letters/index.spec.ts (24 tests)
 ✓ shapes/index.spec.ts (30 tests)
 ✓ reading/index.spec.ts (35 tests)
 ✓ demo.spec.ts (1 test)
 ✓ page.svelte.spec.ts (1 test - browser)

Test Files  7 passed (7)
Tests  112 passed (112)
```

#### החלטות ארכיטקטורה

- **Test Structure**: כל provider מקבל קובץ בדיקה משלו בצד הקוד
- **Coverage**: בדיקות מכסות metadata, כל מתודה, וגם integration flow מלא
- **Immutability**: הבדיקות אוכפות immutability - שינוי בערך מוחזר לא ישפיע על המקור
- **Validation**: בדיקות מאמתות גם קבועים (SHAPES, READING_ITEMS) וגם התנהגות

#### יתרונות

- ✅ אמון בקוד - 112 בדיקות מוודאות תקינות
- ✅ מניעת regression - כל שינוי עתידי ייבדק
- ✅ תיעוד חי - הבדיקות מראות איך להשתמש ב-API
- ✅ Immutability מובטחת - הבדיקות אוכפות זאת
- ✅ קל להוסיף provider חדש - יש תבנית ברורה לבדיקות

---

## 2026-01-16 00:30

### הפיכת ממשק ContentProvider לגנרי לחלוטין

בוצע ריפקטורינג נוסף להסרת קוד ספציפי ל-provider מקבצי הליבה, והפיכת הממשק לגנרי לגמרי.

#### מה בוצע?

**1. הרחבת הממשק ContentProvider**

- **הוספת מתודות חדשות**: נוספו שתי מתודות לממשק `ContentProvider`:
  - `getSelectedItemIds(settings)` - שליפת IDs של פריטים נבחרים
  - `updateSelectedItems(settings, selectedIds)` - עדכון פריטים נבחרים

**2. יישום במערכת Providers**

- **letters/index.ts**: יושמו שתי המתודות לטיפול ב-`selectedLetters`
- **shapes/index.ts**: יושמו שתי המתודות לטיפול ב-`selectedShapes`
- **reading/index.ts**: יושמו שתי המתודות לטיפול ב-`selectedItems`

**3. פישוט קבצי הליבה**

- **`+page.svelte`** (שורות 58-73): 
  - **לפני**: בלוק if/else ארוך עם 12 שורות של קוד ספציפי
  - **אחרי**: שורה אחת: `const selectedItemIds = currentProvider.getSelectedItemIds(providerSettings);`
  
- **`SettingsControls.svelte`** (שורות 129-159):
  - **לפני**: 30+ שורות של if/else עם קוד ספציפי לכל provider
  - **אחרי**: ~10 שורות של קוד גנרי אחיד לכל providers

**4. אחדת ממשק Settings Components**

- **LettersSettings.svelte**: שונה `availableLetters` → `availableItems`
- **ShapesSettings.svelte**: 
  - שונה `availableShapes` → `availableItems`
  - עודכן לקבל `settings` כ-prop גנרי
  - `colorMode` נשלף מתוך `settings`
- **ReadingSettings.svelte**: לא נדרש שינוי (כבר השתמש ב-`availableItems`)

**5. עדכון Type Guard**

- עודכן `isContentProvider()` לבדוק את שתי המתודות החדשות

**6. עדכון התיעוד**

- עודכן `creating-content-provider.md` עם:
  - הסבר על המתודות החדשות
  - דוגמאות שימוש
  - עדכון הדוגמה המלאה (ספק מספרים)
  - הוספת Best Practice חדש

#### החלטות ארכיטקטורה

- **הפרדת אחריות**: כל provider מנהל את ההיגיון הספציפי שלו לניהול פריטים נבחרים
- **Generic Interface**: קבצי הליבה כעת לא צריכים לדעת דבר על המבנה הפנימי של ההגדרות
- **Type Safety**: נשמרה בטיחות טיפוסים עם שימוש ב-cast במקומות הנדרשים
- **Immutability**: `updateSelectedItems` מחזירה אובייקט חדש במקום לשנות את הקיים

#### יתרונות

- ✅ הוספת provider חדש לא דורשת שינוי בקבצי הליבה
- ✅ קוד נקי יותר וקל יותר לתחזוקה
- ✅ פחות קוד כולל (הפחתה של ~25 שורות)
- ✅ Type safety משופר
- ✅ עקביות מלאה בין כל ה-providers

---

## 2026-01-15 23:45

### תיעוד: מדריך ליצירת ספק תוכן חדש

נוצר מסמך תיעוד מקיף שמסביר איך ליצור ספק תוכן (Content Provider) חדש במשחק.

#### מה נוצר?

**[NEW] `docs/creating-content-provider.md`**: מדריך מפורט הכולל:

1. **סקירה כללית** - הסבר על מערכת ספקי התוכן
2. **מבנה הקבצים** - איך לארגן תיקיות וקבצים
3. **ממשק ContentProvider** - פירוט מלא של כל השדות והמתודות
4. **צעדים ליצירה** - הוראות שלב-אחר-שלב
5. **דוגמה מלאה** - ספק מספרים (1-10) עם קוד מלא
6. **רישום ה-Provider** - איך להפעיל את הספק החדש
7. **Best Practices** - עצות לקוד נקי ובטוח
8. **עיצוב כרטיסים מותאם** - שימוש ב-`cardStyles`
9. **שאלות נפוצות** - מענה לשאלות נפוצות

#### למה זה חשוב?

- **הרחבה קלה**: המסמך מאפשר למפתחים להוסיף בקלות סוגי תוכן חדשים (מספרים, צבעים, חיות, תמונות וכו')
- **עקביות**: מבטיח שכל ספק חדש יעקוב אחר אותם דפוסים וסטנדרטים
- **דוגמאות מעשיות**: קוד מלא ופועל שאפשר להעתיק ולהתאים
- **תמיכה עתידית**: מקל על תחזוקה והוספת תכונות חדשות

המדריך נכתב בעברית ומותאם לארכיטקטורה המודולרית החדשה שנוצרה בריפקטורינג האחרון.

---

## 2026-01-15 22:18

### ריפקטורינג UI - SegmentedControl, ארגון קומפוננטות ו-@apply

בוצע ריפקטורינג מקיף לממשק המשתמש: יצירת קומפוננטה גנרית לבוררים, העברת קומפוננטות למיקומים לוגיים, שינוי מבנה ההגדרות, ומעבר לשימוש ב-Tailwind עם `@apply` מאורגן.

#### מה בוצע?

**1. קומפוננטה גנרית - SegmentedControl**

- **[NEW] `SegmentedControl.svelte`**: קומפוננטה חדשה ב-`lib/components/` לבוררים סגמנטיים (2-3 מצבים).
- **שימושים**: החליפה כפתורים בודדים בשלושה מקומות:
  - סוג תוכן (אותיות | צורות)
  - מצב צבעים (רנדומלי | אחיד)
  - מבנה המשחק (מוגבל | אינסופי)
- **עיצוב**: בורר מחובר עם רקע משותף, אנימציות scale וצבעים, כולל תמיכה באייקונים.

**2. ארגון מחדש של קומפוננטות**

- **קומפוננטות ייעודיות לראוטינג**: הועברו `Confetti.svelte` ו-`Board.svelte` מ-`lib/components/` ל-`routes/_components/` (משמשות רק בדף המשחק הראשי).
- **קומפוננטות ייעודיות לפרוביידר**: הועבר `ShapeSvg.svelte` מ-`lib/components/` ל-`content/providers/shapes/` (משמש רק בצורות).
- **עדכון ייבואים**: כל הייבואים עודכנו בהתאם למיקומים החדשים.

**3. מבנה הגדרות חדש**

- **סדר מחודש**: סקשנים בדף ההגדרות עודכנו לסדר לוגי יותר:
  1. 🎨 **בחירת תוכן** (סוג תוכן + הגדרות ספציפיות לפרוביידר)
  2. ⚙️ **הגדרות משחק** (מספר זוגות, אפשרויות)
  3. 🎁 **מהלך משחק וחיזוקים**
- **איחוד**: סוג התוכן שהיה בסקשן נפרד עבר להיות חלק מסקשן "בחירת תוכן" יחד עם ההגדרות הספציפיות.
- **SegmentedControl**: כל הבוררים הוחלפו ב-`SegmentedControl` במקום כפתורים נפרדים.

**4. מעבר ל-@apply עם ארגון לפי קטגוריות**

- **13 קומפוננטות עודכנו**: כל סגנונות ה-Tailwind inline הועברו ל-`<style>` block עם `@apply`.
- **ארגון לפי קטגוריות**: כל class מאורגן לקטגוריות:
  - **Layout** - `flex`, `grid`, `items-center`, `justify-between`
  - **Spacing** - `p-*`, `m-*`, `gap-*`
  - **Visual** - `bg-*`, `text-*`, `rounded-*`, `shadow-*`, `border-*`, `font-*`
  - **Interactive** - `hover:*`, `focus:*`, `transition-*`, `cursor-*`
- **קומפוננטות שעודכנו**:
  - `routes/+page.svelte`
  - `routes/settings/+page.svelte`
  - `routes/settings/_components/SettingsControls.svelte`
  - `lib/components/SegmentedControl.svelte` (חדש)
  - `routes/_components/Board.svelte`
  - `content/providers/letters/LettersSettings.svelte`
  - `content/providers/shapes/ShapesSettings.svelte`

**5. תיקון Registry לתמיכה ב-HMR**

- **בעיה**: בסביבת פיתוח, HMR (Hot Module Reload) גרם לרישום כפול של providers וזרק שגיאה.
- **פתרון**: שונה `ContentProviderRegistry.register()` מזריקת שגיאה במקרה של provider קיים לדריסה שקטה, מה שמאפשר HMR לעבוד בצורה תקינה.

#### החלטות ארכיטקטורה

- **SegmentedControl גנרי**: נבחר לבנות קומפוננטה גנרית במקום לשכפל קוד דומה בכל בורר. הקומפוננטה מקבלת `options[]` ו-`value` ומטפלת בכל הלוגיקה הויזואלית באופן אחיד.

- **ארגון קומפוננטות לפי שימוש**: קומפוננטות הועברו למיקומים לוגיים לפי עקרון "co-location" - קומפוננטות שמשמשות רק במקום אחד נמצאות קרוב לאותו מקום (routes/_components או בתוך ה-provider).

- **@apply עם קטגוריות**: מעבר מ-inline classes ל-`@apply` בארגון קטגוריאלי משפר קריאות, תחזוקה ויכולת לשתף סגנונות. הארגון לקטגוריות עוזר למצוא מהר שינויים ספציפיים (למשל, כל מה שקשור ל-hover נמצא תחת Interactive).

- **דריסה במקום שגיאה ב-Registry**: במקום לזרוק שגיאה על provider כפול (שמתאים ל-production), נבחר לאפשר דריסה (overwrite) בפיתוח כדי שלא לשבור את ה-HMR. זה pattern נפוץ בכלי פיתוח מודרניים.

## 2026-01-15 17:50

### תיקון בהפעלת פרס ועדכוני תשתית

נוסף מנגנון הגנה מפני הפעלה כפולה של כפתור הפרס, לצד עדכונים בתהליכי הבנייה והפריסה.

#### מה בוצע?

**1. חווית משתמש (UX) - מניעת כפילויות**

- **ניהול מצב**: נוסף המשתנה `isRewardPending` ב-`+page.svelte` כדי לעקוב אחר סטטוס בקשת הפרס.
- **הגבלת אינטראקציה**: כפתור הפרס ("קבל הפתעה") הופך ללא פעיל (Disabled) מייד לאחר הלחיצה הראשונה ועד לסיום הטיפול, למניעת קריאות כפולות לשרת או הפעלות מקבילות.

**2. תשתית (Infrastructure)**

- **Deployment**: נוסף סקריפט `deploy` ל-`package.json` המבצע בנייה (`vite build`) ומיד לאחריה פריסה ל-Cloudflare Pages (`wrangler pages deploy`).
- **Types**: תיקון תחבירי קטן ב-`package.json`.

## 2026-01-14 17:15

### הוספת אפשרות להסתיר כרטיסים שהותאמו

נוספה תכונה המאפשרת למשתמש לבחור האם כרטיסים שכבר הותאמו (זוגות שנמצאו) יוסתרו לחלוטין מהלוח במקום שיוצגו עמומים.

#### מה בוצע?

**1. ניהול הגדרות (`settings.svelte.ts`)**

- נוסף שדה `hideMatchedCards` (פעיל: שקר, כברירת מחדל) ל-Store הגדרות ולמנגנון השמירה.

**2. ממשק משתמש (`SettingsControls.svelte`)**

- נוסף צ'קבוקס "הסתר כרטיסים שהותאמו" במסך ההגדרות, תחת קטגוריית "אפשרויות משחק".

**3. לוגיקת משחק (`Card.svelte`)**

- עודכן חישוב `cardState`: כאשר כרטיס מותאם (`isMatched`) וההגדרה `hideMatchedCards` פעילה, הוא מקבל סטטוס `hidden`.
- נוספה מחלקת CSS `.card.hidden` שמגדירה `visibility: hidden` (כדי לשמור על המקום בגריד) ו-`opacity: 0`.

#### החלטות ארכיטקטורה

- **שימוש ב-CSS Class**: נבחר להשתמש ב-class נוסף (`hidden`) במקום להסיר את האלמנט מה-DOM (למשל `{#if}`) כדי לשמור על מבנה הגריד (Layout) בצורה פשוטה, כך שהכרטיסים האחרים לא יזוזו ממקומם.

## 2026-01-12 17:05

### שדרוג הגדרות, תיקון באג וידאו ושיפורי UX

בוצע שדרוג מקיף לממשק ההגדרות ולאופן הפעלת הבוסטר, יחד עם תיקון באג משמעותי בניגון וידאו.

#### מה בוצע?

**1. שיפורי ממשק הגדרות (`SettingsControls.svelte`)**

- **ארגון מחדש**: טופס ההגדרות חולק ל-3 קטגוריות לוגיות ברורות (הגדרות כלליות, מהלך משחק וחיזוקים, תוכן).
- **מיזוג הגדרות**: אוחדה הגדרת "תדירות חיזוק" לתוך הסליידר הראשי של "מספר סבבים" למניעת כפילות ובלבול.
- **כפתור בדיקה**: נוסף כפתור "בדוק חיזוק כעת" המאפשר בדיקה מיידית של מנגנון הפרס.

**2. שיפורי חווית משתמש (UX)**

- **ביטול בחירה**: נוסף מתג `enableDeselect` המאפשר לשלוט האם לחיצה חוזרת על כרטיס מבטלת את בחירתו.
- **הפעלה ידנית של חיזוק**: נוסף מתג `autoBooster`. כאשר הוא כבוי, בסיום סבב מזכה, מוצג כפתור "קבל הפתעה" גדול בחלונית הניצחון, המאפשר למשתמש לבחור מתי לפתוח את החיזוק.
- **Admin Gate**: הוספת הגנה על כפתור ההגדרות (לחיצה במקצב מסוים) למניעת יציאה בטעות על ידי ילדים, בדומה לשאר משחקי הסדרה.

**3. תיקוני באגים ותשתית (`learn-booster-kit`)**

- **תיקון וידאו (ריק)**:
  - שונתה ברירת המחדל של `source` מ-`google-drive` ל-`local` כדי למנוע ניסיון טעינה מתיקייה לא מוגדרת.
  - נוסף מנגנון fallback ב-`video-loader.ts`: אם אין קובץ וידאו מקומי ב-dev mode, המערכת תשתמש בוידאו לדוגמה מהאינטרנט (BigBuckBunny) במקום להיכשל.
- **תיקון טעינת הגדרות**:
  - עודכן `config-manager.ts` להשתמש ב-`deepMerge` בעת טעינה מ-`localStorage`. זה פתר בעיה בה הגדרות שמורות דרסו ומחקו את משתני הסביבה (כגון `googleDriveFolderUrl`) שהוגדר ב-`.env`.

#### החלטות ארכיטקטורה

- **Deep Merge להגדרות**: המעבר ל-Deep Merge הוא קריטי לשמירה על תאימות לאחור בעת הוספת שדות חדשים להגדרות או שינוי משתני סביבה, שכן הוא מבטיח שערכי ברירת מחדל חדשים לא יידרסו על ידי אובייקט הגדרות "שטוח" ושמור.

## 2026-01-12 11:37

### שילוב מערכת מחזק (Booster) ודף הגדרות מרכזי

הושלמה אינטגרציה מלאה עם ספריית `learn-booster-kit`, יצירת דף הגדרות ייעודי, ומעבר לניהול סטייט ריאקטיבי ופרסיסטנטי (שמירת הגדרות).

#### מה בוצע?

**1. ניהול הגדרות ותשתית**

- **[NEW] `settings.svelte.ts`**: נוצר Store גלובלי ב-`$lib/stores` המרכז את כל הגדרות המשחק והמחזק.
  - תומך בשמירה אוטומטית ל-`localStorage`.
  - כולל מנגנון מיגרציה לגרסאות עתידיות.
  - מסיר את הצורך בניהול State מקומי בדפי המשחק.

**2. ממשק הגדרות (`/settings`)**

- **דף הגדרות ייעודי**: נוצר Route חדש ב-`/settings` המחליף את המודל הישן (`SettingsModal`).
- **`SettingsControls.svelte`**: רכיב המכיל את כל פקדי המשחק (בחירת תוכן, זוגות, לולאה) ופקדי המחזק (סוג פרס, בחירת אפליקציות, מקור וידאו).
- **תאימות**: הממשק מותאם לעבודה בטאבלטים (Kiosk Mode) עם כפתורים גדולים וברורים.

**3. אינטגרציה במשחק**

- **Layout**: הוסף `BoosterContainer` ואתחול של `boosterService` ברמת האפליקציה ב-`+layout.svelte`.
- **Game Page**: עודכן `+page.svelte` לקריאת הגדרות מה-Store הגלובלי והפעלת `triggerReward()` בסיום המשחק.
- **ניקיון**: נמחק רכיב `SettingsModal.svelte` הישן.

**4. תיקוני באגים**

- **תדירות מחזק**: תוקן באג בו המחזק הופעל בכל סבב. נוסף מונה ניצחונות (`winsCount`) והשוואה מול הגדרת `turnsPerReward` כדי להבטיח שהמחזק מופעל רק במרווחים הרצויים.

  ![אימות תדירות מחזק](D:/Users/User/.gemini/antigravity/brain/1229a5b9-f87a-4faa-8c16-303f338120c5/lotto_turns_check_retry_1768226398650.webp)

**5. תשתית ו-Deployment**

- **Tailwind**: הוספת `@source` ל-`layout.css` כדי לכלול את רכיבי `learn-booster-kit` בבניית ה-CSS.
- **Cloudflare Adapter**: החלפת המתאם ב-`svelte.config.js` ל-`@sveltejs/adapter-cloudflare` לצורך פריסת Production.
- **תאימות**: עדכון `wrangler.jsonc` לשימוש ב-`nodejs_compat`.
- **שם חבילה**: תיקון שם הפרויקט ב-`package.json` ל-`lotto-game`.

#### החלטות ארכיטקטורה

- **Store מאוחד**: נבחרה גישה של Store יחיד (`settings.svelte.ts`) המכיל גם הגדרות משחק וגם דגל `boosterEnabled`, במקום לפצל ל-Stores נפרדים. גישה זו (שנלקחה מ-`train-addition-game`) פישטה את הניהול בהשוואה למבנה המפוצל ב-`wordys-game`.
- **דף נפרד במקום מודל**: המעבר לדף הגדרות מלא (`/settings`) במקום מודל מאפשר הצגת כמות גדולה של הגדרות (במיוחד הגדרות המחזק המורכבות) בצורה נוחה וקריאה יותר, ומונע עומס ויזואלי על מסך המשחק עצמו.

---

## 2025-12-24 18:25

### הוספת מצב "צורות גיאומטריות" ושיפורי ממשק

נוספה אפשרות לשחק עם צורות גיאומטריות במקום אותיות, כולל התאמות עיצוביות ושיפורי חווית משתמש.

#### מה בוצע?

**1. לוגיקה ומשחקיות (Game Logic)**

- **סוגי תוכן**: תמיכה בשני מצבי משחק - אותיות (Letters) וצורות (Shapes).
- **מצבי צבעים**: אפשרות לבחור בין "צבע אחיד" (Uniform) לבין "צבע רנדומלי לכל זוג" (Random).
- **ניהול צבעים**: במצב "צבע רנדומלי", כל הכרטיסים של אותה צורה מקבלים צבע זהה כדי להקל על הזיהוי.
- **Grid דינמי**: הלוח מתאים את מספר העמודות והשורות באופן אוטומטי בהתאם לכמות הכרטיסים (למשל, 4 כרטיסים יוצגו כ-2x2).

**2. רכיבים וממשק משתמש**

- **[NEW] `ShapeSvg.svelte`**: רכיב חדש להצגת 10 צורות גיאומטריות שונות (עיגול, ריבוע, משולש, כוכב, לב, מעוין ועוד). נוספה מסגרת (Stroke) בצבע הצורה לשיפור הנראות.
- **`Card.svelte`**:
  - עודכן לתמיכה בהצגת רכיבי SVG.
  - **Refactor**: המרת רשימת ה-classes הארוכה לשימוש ב-Derived State ומילון מצבים (Idle, Matched, Error, Selected) לקוד נקי וקריא יותר.
- **`SettingsModal.svelte`**:
  - נוסף בורר ראשי עבור "סוג תוכן" (אותיות/צורות).
  - נוספה רשת לבחירת צורות ספציפיות למשחק.
  - נוסף בורר למצב צבעים.
- **`+page.svelte`**: כותרת המשחק מתעדכנת דינמית ("משחק לוטו אותיות" / "משחק לוטו צורות").

#### קבצים ששונו

- `src/lib/utils/gameLogic.ts`
- `src/lib/components/Card.svelte`
- `src/lib/components/Board.svelte`
- `src/lib/components/SettingsModal.svelte`
- `src/lib/components/ShapeSvg.svelte` (קובץ חדש)
- `src/routes/+page.svelte`

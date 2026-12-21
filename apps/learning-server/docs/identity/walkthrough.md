# יומן פיתוח של זהויות וצימוד בשרת הלמידה

## 2026-12-21 13:40 IST

נוספו [נתיבי ניהול וצימוד](../../src/identity/index.ts), [אימות לכל בקשה](../../src/identity/access.ts) ו[חוזה אחסון ומדיניות הרשאות](../../../../packages/learning-platform/src/identity/index.ts). הבסיס לפיתוח ולבדיקות הוא `5dd04bc4d4c70d9bd87282da4f30f2f5614fc72f`.

### חיבור ליישום המארח

```ts
import { createIdentityApi } from './identity';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';

const { app: identities, authenticate } = createIdentityApi({
  store: sqliteIdentity(db),
  identify: request => auth.identify(request),
  now: Date.now,
  deviceLifetimeMs
});
app.route('/', identities);
app.route('/', createMediaApi({ store: mediaStore, authenticate, now: Date.now, readContent }).app);
app.route('/', createApi({ ...dependencies, authenticate }));
```

- השרת המארח מגן על מקורות המורה והמשחק לפני רישום הנתיבים. יש לרשום את הזהויות והמדיה לפני הנתיב הכללי של נתיבי התוכן. החיבור ל־Better Auth ולנקודות הכניסה נפרד. `identify` מחזיר `{subject,email}` של מושב מאומת או `null`. מזהה הספק הקבוע צריך להתאים ל־`id` של גרסה 1 והכתובת חייבת להיות מאומתת. ההזמנה נבדקת לפי כתובת ואסימון חד־פעמי. אחרי קבלה השיוך נקבע לפי המזהה הקבוע.
- `deviceLifetimeMs` נדרש במפורש. הערך `null` מציין צימוד עד לביטול. מספר שלם וחיובי מציין משך במילישניות מאישור המורה. לתלמיד נשלחת כותרת `Authorization: Bearer` בלבד עם `credentials: 'omit'`. בקשה שמשלבת עוגייה וכותרת זיהוי נדחית. למורה אין `learning.record`. למכשיר יש רק `content.read` ו־`learning.record` לתלמיד ולסביבה שנקבעו. באחריות המארח לוודא הצמדת גרסת תוכן לאצוות המכשיר ובדיקת ההפניה המדויקת לקובץ.
- לנתיבי תוכן, מדיה ומעקב מעבירים את אותה פונקציית `authenticate`. שירות היעד בודק פעולה ותחום באמצעות `allowed`. זהות לא מאומתת מחזירה `null`, וזהות מאומתת ללא גישה מקבלת הרשאות ריקות. בכשל אחסון בזמן אימות, מטפל השגיאות של המארח צריך להחזיר כשל זמני ללא פרטי החריגה. התשובות פרטיות עם `no-store`.
- SQLite מקבל חיבור `bun:sqlite` בבעלות המארח. עבור PostgreSQL מייבאים `connectPostgresIdentity` מתוך `platform-storage/identity/postgres` ומקבלים ב־`await connectPostgresIdentity(url)` את `{store,close}`. בחירת ספק הזהויות עצמאית מספקי התוכן והמעקב. שני המתאמים מריצים מיגרציות בהקמה. ל־Worker מייבאים רק `d1Identity(binding)` מתוך `platform-storage/identity/d1` אחרי טעינת `worker-config`. לפני השימוש מריצים לפי הסדר כל `statement` במערכי `statements` של `identityMigrations` מתוך `platform-storage/identity/migration`. אין מעבר אוטומטי למסד אחר בכשל.

### חוזה HTTP

כל הנתיבים מתחילים ב־`/v1`. להלן `W=/v1/workspaces/:workspace`,‏ `L=W/learners/:learner`. כתיבות POST מקבלות אובייקט JSON עד 4 KiB.

| נתיב | שימוש |
| --- | --- |
| `GET /v1/me`,‏ `POST /v1/workspaces` | סביבות נגישות ויצירת סביבה לפי `name,kind`. אפשר ליצור סביבה אישית או ארגונית. בחירת סביבה מפורשת בנתיב כל בקשה |
| `GET/POST W/learners` | רשימת תלמידים עם הרשאות לכל כינוי, ויצירה לפי `nickname` בידי בעל הסביבה |
| `GET/POST L/invitations`,‏ `DELETE L/invitations/:id` | בעלים רואה הזמנות פעילות, יוצר לפי `email,role,expiresAt` ומבטל לפני או אחרי קבלה. רק היצירה מחזירה אסימון |
| `POST /v1/invitations/accept` | קבלה לפי `token` חד־פעמי וחשבון מתאים. רמות `summary`,‏ `events`,‏ `typing` מצטברות רק אצל אותו תלמיד באותה סביבה ובתוך התוקף |
| `POST /v1/pairings` | מכשיר שולח `{}` ומקבל `code,claimToken,expiresAt`. קוד בן שמונה ספרות כמחרוזת, כולל אפסים מובילים. הבקשה בתוקף חמש דקות |
| `GET/POST L/devices`,‏ `DELETE L/devices/:id` | בעלים רואה צימודים תקפים, מאשר פעם אחת לפי `code` ומבטל גם לפני מימוש. עד המימוש הרשימה כוללת גם `claimExpiresAt` |
| `POST /v1/pairings/claim` | המכשיר שולח `claimToken`. עד האישור מתקבל `409 pending`. אחרי האישור מקבלים פעם אחת סוד נפרד ופרטי השיוך |
| `GET /v1/device` | אימות חוזר בחיבור לרשת עם סוד המכשיר. התשובה כוללת מזהי סביבה, תלמיד ומכשיר, כינוי ו־`expiresAt` שערכו `null` בצימוד קבוע |

[מנגנון הצימוד](../../src/identity/pairing.ts) משתמש במונים מתמידים ובכתיבה מותנית. הגדרות הפיתוח הן עד חמישה ניסיונות אישור למורה בחמש דקות לרבות הצלחות, עד 60 בקשות חדשות בדקה ו־120 מימושים כושלים בדקה לכל המאגר. חריגה מחזירה `429 rate_limited`. לפני פריסה יש להתאים מכסות ולחבר הגבלת עומס לפי מקור מהימן. אסימונים אקראיים באורך 32 בתים נשמרים כגיבובים מופרדים לפי מטרה. אובדן תשובת המימוש דורש צימוד חדש. ביטול נאכף בבקשה הבאה לשרת. במצב מנותק הלקוח אוכף תפוגה אם הוגדרה. ביטול מרחוק ייוודע בחיבור הבא.

### גרסאות ובקרה

[ארכיון הסכמות](../../../../packages/learning-platform/src/identity/schemas/v1.ts) כולל שישה מסמכים עצמאיים. [הקורא readIdentity](../../../../packages/learning-platform/src/identity/migrations/index.ts) מאמת קלט לפי הסוג ו־`schemaVersion`. [גרסה 2 של הצימוד](../../../../packages/learning-platform/src/identity/schemas/pairing-v2.ts) מאפשרת `approval.expiresAt: null` במפורש. שדרוג מגרסה 1 משמר את מועד הפקיעה, המימוש והביטול. המסמך המשודרג נכתב בשינוי המותנה הבא. שאר המסמכים בגרסה 1. גרסה חסרה או פגומה נדחית, וגרסה עתידית מחזירה `unsupported`. אין איפוס. [המיגרציה הפיזית הראשונה](../../../../packages/platform-storage/src/identity/migration.ts) יוצרת טבלה ואינדקסים בהפעלה חוזרת בטוחה. [המתאם](../../../../packages/platform-storage/src/identity/sql.ts) בודק התאמה בין המסמך למפתחות החיפוש. `revision` מיועד לבקרת כתיבה מתחרה.

| מסמך | נתונים מקוננים שגרסתם מנוהלת עם המסמך |
| --- | --- |
| `workspace`,‏ `learner` | יוצר וזמן יצירה |
| `invitation` | תחום, מקבל, תוקף, יצירה, קבלה וביטול עם מזהה מבצע וזמן |
| `pairing` | מועדי בקשה, אישור, מימוש וביטול, שיוך, בעלים וגיבובים |
| `attempts` | מספר ניסיונות וסוף החלון |
| `audit` | החלטת הרשאה לקריאת אירועים או הקלדות וסירוב לניהול תלמיד, עם מזהים, זמן ותוצאה |

החלטות הקריאה נרשמות לפני מסירת הנתונים. יומן הבקרה אינו מכיל תוכן לימודי, הקלדות, כתובות דוא"ל או סודות. שינויי ניהול מוצלחים מתועדים בשדות הרשומה עצמה באותה כתיבה. אין בשלב זה מדיניות שמירה סופית או הגנה ברמת שורות ב־PostgreSQL. באתחול נדרשת הרשאה ליצירת טבלאות ואינדקסים. לפני ייצור נדרש חיבור תפעולי נפרד למיגרציות.

### אימות מקומי

אחרי `bun install --frozen-lockfile` בשורש מריצים מתוך `apps/learning-server` את `bun run check`,‏ `bun test test/identity` ו־`node --experimental-strip-types test/identity/d1.ts`. בדיקות PostgreSQL דורשות `LG_TEST_POSTGRES` למסד ניסוי מבודד. נבדק מול PostgreSQL 17.12 על שקע Unix מקומי, SQLite ו־D1 מקומי ב־Miniflare. לא נדרשו חשבונות אמיתיים או משאבי ענן.

בדיקת הטיפוסים, עשר בדיקות הזהויות ו[בדיקת D1](../../test/identity/d1.ts) עברו. [החוזה המשותף](../../test/identity/contract.ts) מכסה כמה שיוכים, מורה זר, אישורים מתחרים, ביטול, סיכום וסינון הקלדות דרך שירות הלמידה. [בדיקות מחזור החיים](../../test/identity/lifecycle.test.ts) מכסות פתיחה מחדש, גבולות תפוגה, ניסיונות מקבילים, אימות לנתיבי מדיה ובידוד רשומות לא מורשות. [בדיקות הגרסאות](../../test/identity/versions.test.ts) מכסות את כל הסוגים, קריאה חוזרת ודחיית קלט פגום בלי לדרוס את המקור. בדיקת החיבור כאן משתמשת בספק כניסה סינתטי ובתוכן ומעקב בזיכרון. שילוב Google, קבצים ממשיים ובדיקה בשני לקוחות מתבצעים בנפרד.

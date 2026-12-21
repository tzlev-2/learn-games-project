# יומן התחברות מורים

## 2026-12-21 13:41 IST

### כניסה ויציאה דרך Google ו־Better Auth

נוסף [מתאם שרת](../../src/auth/index.ts) עבור Bun עם Better Auth בגרסה `1.7.31`. הוא מספק `handle`, `identify` ו־`close`. חיבור המתאם לשרת ולשכבת ההרשאות נעשה בנקודת הכניסה של היישום. אין במתאם הרשאות לסביבה או לתלמיד.

#### הפעלה וחיבור

דוגמת מיפוי של משתני סביבה למפעל, בצד השרת בלבד. הסודות מוזרקים לתהליך ממקור מוגן. `BETTER_AUTH_SECRET` צריך להיות ערך אקראי קבוע של 32 בתים לפחות, למשל בתצורת base64url. יש לשמור אותו בין אתחולים. הלקוח הייעודי של Google הוא מסוג Web application.

```ts
import { createGoogleAuth } from './auth';

const auth = await createGoogleAuth({
  origin: process.env.LG_TEACHER_ORIGIN!,
  secret: process.env.BETTER_AUTH_SECRET!,
  clientId: process.env.GOOGLE_CLIENT_ID!,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
  storage: { kind: 'sqlite', file: process.env.LG_AUTH_SQLITE_FILE! }
});
```

- ל־PostgreSQL מעבירים `storage: { kind: 'postgres', url: process.env.LG_AUTH_DATABASE_URL! }`. המפעל מקבל ערכים מפורשים. אסור לייצא את הסודות ללקוח או לכתוב אותם ליומן.
- המקור חייב להיות כתובת מלאה ללא נתיב או לוכסן מסיים. בייצור נדרש HTTPS. בפיתוח אפשר להשתמש ב־HTTP מקומי. למקור מורה לדוגמה [localhost בפורט 3100](http://localhost:3100) מגדירים ב־Google את [כתובת החזרה המדויקת](http://localhost:3100/api/auth/callback/google). בסביבה אחרת מצרפים למקור המורה את `/api/auth/callback/google`. ראו [תיעוד Better Auth](https://www.better-auth.com/docs/authentication/google).
- מעבירים `auth.handle` לנתיבי `/api/auth/*` במקור המורה בלבד ואת `auth.identify` לשכבת הזהויות. בסגירה מפעילים `await auth.close()`. בשרת תיווך יש לשמר בנפרד את כל כותרות `Set-Cookie`, את מקור הבקשה הציבורי המאומת ואת כותרות הדפדפן. אין לרשום את שאילתת החזרה, העוגיות או כותרות האימות.
- כניסה ויציאה דורשות `Origin` זהה, גוף JSON עד 4 KiB וללא כותרת `Authorization`. הזיהוי דורש יעד תואם ומקור מורה. בקריאת GET בלי `Origin` צריך `Sec-Fetch-Site: same-origin` או `Referer` מאותו מקור. החזרה מ־Google היא ניווט GET שנבדק באמצעות מצב חד־פעמי ועוגיית מצב חתומה. הפורטל והמשחק צריכים מארח נפרד מעוגיית המורה.

#### זיהוי ושמירה

[ספק Google](../../src/auth/google.ts) מבקש `openid email`, משתמש בהחלפת קוד עם PKCE ומחייב התאמה של `nonce`. לפני קריאת הפרופיל הוא מפעיל את אימות אסימון הזהות של הספרייה מול מפתחות הספק, המנפיק, הקהל והתוקף. נדרשים `email_verified` ו־`sub` תקין. `azp`, אם קיים, חייב להתאים למזהה הלקוח.

המזהה המוחזר מורכב מהקידומת `google:` ומ־SHA-256 של `sub` בייצוג הקסדצימלי, כדי לעמוד בסכמת המזהים של השרת. המושב נבדק במסד בכל בקשה, כולל תוקף וקיום חשבון Google יחיד. כתובת מעודכנת מתחלפת בכניסה מחדש. [קישור חשבונות](https://better-auth.com/docs/concepts/users-accounts#account-linking) כבוי. התנגשות דוא"ל בין שני חשבונות נדחית. לפי [מפרט Google](https://developers.google.com/identity/openid-connect/openid-connect), דוא"ל עשוי להשתנות. [אזהרת Google לגבי כתובות צד שלישי](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) מחייבת תשומת לב בעת הזמנה. גם כאשר הדוא"ל אומת בעבר, יש לדרוש בנוסף מסירת אסימון הזמנה חד־פעמי לנמען בערוץ מאומת.

[מיגרציה 001](../../src/auth/migrations/001-better-auth.ts) שומרת את מבנה הספרייה בנפרד ממיגרציות התוכן והמעקב. אין מסמך מוצר עצמאי בתחום הזה. ספריית Better Auth קוראת את שורות המשתמש, החשבון, המושב ורשומת האימות הזמנית, כולל תוכן המצב המקונן. הגרסה המשותפת שלהן רשומה ב־`lg_auth_migrations` עם מספר וגרסת הספרייה. לכולן קידומת `lg_auth_`. אסימוני הגישה, הרענון והזהות של Google אינם נשמרים. מסד המושבים מכיל מידע רגיש ויש להגביל אליו גישה.

[האחסון](../../src/auth/storage.ts) משתמש ב־[SQLite של Bun](https://better-auth.com/docs/adapters/sqlite) או ב־[PostgreSQL עם pg.Pool](https://www.better-auth.com/docs/adapters/postgresql). בהרצה ראשונה צריך הרשאות ליצירת טבלאות ואינדקסים. המיגרציה מתבצעת בעסקה עם נעילת כתיבה ב־SQLite או נעילה מייעצת ב־PostgreSQL. פתיחה חוזרת מאמתת את ההיסטוריה ובודקת את המבנה מול `getMigrations`. היסטוריה לא מוכרת ומבנה חסר עוצרים את האתחול. בשדרוג הבא מוסיפים מיגרציה ממוספרת אחרי השוואה מול הסכמה של גרסת היעד, בלי לשנות את 001. אין תמיכה במתאם הזה ב־D1, ב־Worker או במסד זיכרון. אין מעבר אוטומטי בין ספקי מסד.

#### קבלה מקומית

[ספק הבדיקה](../../test/auth/provider.ts) נטען רק מתוך בדיקות, מסרב לפעול בייצור ומאזין ב־loopback. אין מתג בדיקה בשרת הרגיל. מפעילים פעם אחת בתהליך הבדיקה, כאשר מקור המורה ידוע.

```ts
import { createTestAuth } from './test/auth/provider';

const auth = await createTestAuth({
  origin: teacherOrigin,
  storage: { kind: 'sqlite', file: testDirectory + '/teacher.test.sqlite' }
});
```

1. השתמשו בקובץ חדש בסיומת `.test.sqlite`. לשחזור מושב בין הפעלות העבירו גם `secret` אקראי זהה לשתי ההפעלות. בלי פרמטר זה כל הפעלה מייצרת סוד חדש.
2. ממקור המורה שולחים `POST /api/auth/sign-in/social` עם `{provider:"google",callbackURL:location.origin+"/"}`. מנווטים אל `url` שהתקבל. כתובת הבוחר נמצאת תחת `auth.providerOrigin`.
3. לחיצה על `button[value="owner"]`, `button[value="viewer"]` או `button[value="stranger"]` בוחרת בהתאמה את `owner@example.test`, `viewer@example.test` או `stranger@example.test`. הספק מנפיק קוד חד־פעמי, בודק את אתגר PKCE וחותם על אסימון במפתח זמני. Better Auth חוזרת ל־`/` עם עוגיית מושב. בחירת זהות לא מעניקה תפקיד. יש ליצור סביבה והזמנה דרך ממשק המורה. `button[value="deny"]` מחזיר ל־`/?error=authentication_failed`.
4. ליציאה שולחים `POST /api/auth/sign-out` עם `{}`. בסיום מפעילים `await auth.close()` לסגירת הספק והמסד.

#### אימות

משורש המאגר מריצים `bun install --frozen-lockfile`. בתוך `apps/learning-server` מריצים את הפקודות הבאות.

```sh
bun run check
bun test ./test/auth
bun run test
bun test/auth/browser.ts
```

- בדיקת הטיפוסים עברה. [שבע בדיקות ההתחברות](../../test/auth/auth.test.ts) עברו כולל SQLite ו־PostgreSQL מקומי. לבדיקת PostgreSQL מגדירים `LG_TEST_AUTH_POSTGRES` לכתובת מסד ניסוי מבודד בלבד. נשמרות בו רשומות סינתטיות. ללא הגדרה זו הבדיקה הייעודית מדולגת.
- בהרצת השרת עברו 21 בדיקות. בדיקת PostgreSQL של התוכן דורשת בנפרד `LG_TEST_POSTGRES`. היא דולגה בהרצה הכללית ועברה בהרצה ממוקדת עם `bun test test/api.test.ts --test-name-pattern '^PostgreSQL$'`.
- [בדיקת הדפדפן](../../test/auth/browser.ts) עברה ב־Chromium 156 בפרופיל מבודד עבור שלוש הזהויות וביטול, כולל רענון ויציאה. ניתן להגדיר `LG_TEST_CHROMIUM` לנתיב הבינארי המקומי. הבדיקה מפעילה שרת מצומצם לאימות הכניסה בלבד. הקבלה המשולבת של ממשק המורה והמשחק נפרדת.
- נבדקה כתובת ההרשאה שנוצרת מול ספק Google האמיתי. לא נעשתה כניסה חיה לחשבון ולא נוצר לקוח ענן.

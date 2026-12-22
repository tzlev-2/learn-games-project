# סביבת הניסוי למשחקי הלמידה ב־Cloudflare

[ממשק המורה](https://test.learn-games.tzlev.ovh/) פתוח לציבור. "כניסה עם Google" מיועדת ליצירת סביבת עבודה אישית או לקבלת הזמנה. אפשר לפתוח את [איפה האות?](https://test.learn-games.tzlev.ovh/find-letter) ואת [Wordys](https://test.learn-games.tzlev.ovh/wordys) גם בלי חשבון. משתמשים בנתוני דוגמה בלבד. המדיניות לשמירת מידע על תלמידים אמיתיים עדיין פתוחה.

## בדיקת תרגול אותיות והברות

ראו [מדריך הפעלה למורה](../../find-letter-game/docs/teacher.md). אפשר לתרגל ללא הקצאה. שני המשחקים משתמשים באותו צימוד רק באותו מקור ובאותו פרופיל דפדפן, עם הסכמה נפרדת לכל משחק.

## בדיקת תרגול Wordys

1. במחשב נכנסים עם Google, יוצרים סביבה ותלמיד בכינוי. מפרסמים אוסף ומקצים אותו לתלמיד. אפשר להתחיל במילה אחת.
2. בטאבלט פותחים את קישור המשחק. באייפד מומלץ להוסיף את המשחק למסך הבית אחרי ההפניה, לפתוח מהסמל ורק אז לצמד. לוחצים על "חיבור למורה", ממתינים כשנייה ולוחצים פעמיים. בוחרים "יצירת קוד צימוד". קוד הבקשה תקף לחמש דקות.
3. בכרטיס התלמיד במחשב נכנסים ל"מכשירים" ומאשרים את הקוד. בטאבלט לוחצים על "בדיקת אישור" ובודקים את הכינוי. אם רוצים דוח, מפעילים במפורש "שמירת תרגול ושליחה למורה בצימוד הזה".
4. לוחצים על "עדכון תרגולים וסנכרון". מחכים לאישור שההורדה הסתיימה לפני ניתוק. אחרי התרגול והסנכרון פותחים את "דוח התקדמות" במחשב. ראו [מדריך הצימוד](../../wordys-game/docs/device.md) ו[מדריך המורה](../../teacher-dashboard/README.md).

## תצורה

[ה־Worker](../src/cloudflare/worker.ts) בשם `learn-games-test` מגיש שלוש בניות סטטיות בשני מקורות. [הדומיין המותאם](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) מפנה למסך המורה. הנתיב `/wordys` מפנה למקור המשחק ב־`workers.dev`. הנתיב `/find-letter` מפנה אל `/find-letter/` באותו מקור משחק. לכל משחק תיקיית נכסים ומטמון ציבורי נפרדים. כל משחק ניגש רק לנתיבי הצימוד והמכשיר לפי [חוזה הדפדפן](../src/browser.ts). אין צורך בעוגיית מורה או ב־CORS כדי לשחק. האתר הראשי ופרויקטי Pages של המשחקים עצמאיים מהפריסה הזו.

במקור המורה מסלול `/v1` ותתי־הנתיבים שלו מוגנים ביישום Cloudflare Access מסוג Self-hosted עם ספק Google הקיים ומדיניות כניסה לפי שיטת ההזדהות, ללא רשימת כתובות. הדף הראשי והקבצים הסטטיים פתוחים. כניסה עוברת דרך `/v1/login`. [מתאם הזהות](../src/cloudflare/access.ts) מאמת את [אסימון היישום](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) מול מפתחות הספק, המנפיק, הקהל והתוקף. המזהה נשמר עם קידומת `access:`. שירות הזהויות בודק כל פעולה בסביבה ובתלמיד. לקוח מקומי עם Better Auth ממשיך לפעול בנפרד, ללא איחוד זהויות אוטומטי לפי כתובת דוא"ל.

| משאב | תפקיד |
|---|---|
| `learn-games-test-identity` | D1 לזהויות, סביבות, הזמנות וצימוד |
| `learn-games-test-content` | D1 לגרסאות אוספים והקצאות |
| `learn-games-test-tracking` | D1 לאירועים, אינדקסים ונקודות המשך |
| `learn-games-test-media` | R2 פרטי, בלי דומיין ציבורי. הגישה דרך השרת |

מושב המורה ב־Access תקף ל־12 שעות. בצימוד חדש יש להשלים את האישור בשני הצדדים בתוך חמש דקות מיצירת הקוד. לאחר מכן הצימוד תקף עד שבעל הסביבה בוחר "מכשירים" ואז "ביטול צימוד". ביטול נאכף בשרת בבקשה הבאה. מכשיר ללא רשת יכול להמשיך לתרגל תוכן שהורד עד שיתחבר. מומלץ לסנכרן דיווחים לפני ביטול יזום. מחיקת נתוני האתר או ניתוק מקומי במכשיר יחייבו צימוד מחדש.

מועד הפקיעה של צימוד ישן נשמר בשדרוג. אחרי כתיבת מסמכי צימוד בגרסה 2 יש להשתמש רק בשרת ובמשחק המכירים גרסה זו. אם המשחק היה פתוח בזמן העדכון יש לסגור את החלונות הישנים ולפתחו מחדש עם רשת לפני שמבקשים קוד.

## עדכון הסביבה הקיימת

בוחרים את חשבון האזור ב־`CLOUDFLARE_ACCOUNT_ID`. מזהי שלושת מסדי הניסוי ב־`LG_IDENTITY_ID`, `LG_CONTENT_ID` ו־`LG_TRACKING_ID` מגיעים מ־`cf d1 list`. לוקחים את `LG_ACCESS_AUD` מהיישום המגן על `test.learn-games.tzlev.ovh/v1`, את `LG_ACCESS_ISSUER` מהדומיין של צוות Access כולל `https://` בלי לוכסן מסיים, ואת `LG_WORKERS_SUBDOMAIN` מקידומת החשבון ב־`workers.dev`. מגדירים `LG_DEVICE_LIFETIME_MS=until-revoked`. אין להעתיק הגדרות פרטיות לקוד הדפדפן או למאגר.

מריצים משורש הפרויקט בסביבת בנייה נקייה, ללא `LG_BUILD` או הגדרות ההדגמה המקומית.

```sh
bun install --ignore-scripts --frozen-lockfile
VITE_LEARNING_PILOT=1 bun run --filter teacher-dashboard build
(cd apps/find-letter-game && LG_CF_TEST=1 bun run vite build)
(cd apps/wordys-game && LG_CF_TEST=1 bun run vite build)
cd apps/learning-server
bun run check
node --experimental-strip-types test/cloudflare-pilot.ts
node --experimental-strip-types test/product-d1.ts
bun src/cloudflare/stage.ts
wrangler deploy --dry-run --config .localappdata/cloudflare/wrangler.json
```

[הכנת הפריסה](../src/cloudflare/stage.ts) מעתיקה רק את בניות שלושת הלקוחות ללא מפות מקור ומייצרת תצורה מקומית. בעת שינוי סכמות בודקים את [נוהל השדרוג](storage.md) ואת היעד לפני הפעלת המיגרציות. [פקודות המיגרציה](../src/cloudflare/migrations.ts) מייצרות אצווה לכל תחום. לדוגמה, למעקב בלבד, מעבירים את פקודות הטריגרים בשלמותן.

```sh
cf d1 query "$LG_TRACKING_ID" --batch "$(bun src/cloudflare/migrations.ts tracking)"
```

אחרי אישור פריסה מריצים מתוך תיקיית השרת. [הבדיקה החיה](../e2e/cloudflare.ts) פותחת פרופילים מבודדים, מגיעה למסך Google, יוצרת בקשת צימוד זמנית אחת ומוודאת שניתן לפתוח את המשחק בלי רשת. הבדיקה אינה מאשרת את הצימוד ואינה מתחברת לחשבון של אדם. אפשר להגדיר `LG_CHROMIUM` לדפדפן מותקן.

```sh
wrangler deploy --config .localappdata/cloudflare/wrangler.json
bun e2e/pilot-assets.ts
bun e2e/cloudflare.ts
bun e2e/pilot-assets.ts
```

[בדיקת הנכסים](../e2e/pilot-assets.ts) משווה את תוכן הקבצים מול הבנייה המקומית גם בנתיבים ישירים. בזמן הפצה בודקים שוב אם קובץ עדיין חסר. אין לחזור על בקשות צימוד כדי לבדוק את הפצת הקבצים.

במקרה של תקלה בודקים את [בדיקת החיות](https://test.learn-games.tzlev.ovh/health), את תעודת הדומיין ואת מסלול הכניסה. אפשר לחזור לגרסה קודמת של ה־Worker בתנאי שקוראי הסכמות שלה תואמים לנתונים. חזרה לגרסת יישום אינה מחזירה גרסאות של D1 או קבצים ב־R2.

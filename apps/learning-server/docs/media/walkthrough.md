# יומן פיתוח והפעלת שירות המדיה הפרטי

## 2026-12-22 08:03 IST

### הסרת גרסת קובץ בהוראת שירות מחיקת תלמיד

נוספה ל־[חוזה המדיה](../../../../packages/learning-platform/src/media/index.ts) פעולת `remove` פנימית לפי סביבה והפניה פרטית מאומתת. שני הספקים מסירים גרסה מדויקת ומאפשרים בקשה חוזרת גם כשהקובץ כבר חסר. הספק המקומי מסיר גם תיקיית מפתח ריקה. נתיבי ההעלאה והמסירה מקבלים הרשאות קריאה ויצירה בלבד. בדיקת השיתוף בין גרסאות התוכן קודמת להסרה ובאחריות מאגר התוכן.

עברו `bun run check`, בדיקות המדיה המקומיות כולל פתיחה חוזרת והסרה כפולה וחוזה הקריאה והכתיבה של R2 ב־Miniflare.

## 2026-12-21 13:40 IST

### העלאה, פרסום ומסירת גרסה של תמונה או שמע

נוסף [מודול HTTP](../../src/media/index.ts) שמחבר זהות מאומתת, קריאת תוכן אישי ו[חוזה אחסון](../../../../packages/learning-platform/src/media/index.ts). ההפניה בכרטיס נשארה במבנה `Resource` של גרסת הרשת הראשונה. הלקוח מקבל מזהה וגרסה בלבד. המודול אינו מספק כתובות לדלי, רשימת קבצים או גישה ציבורית.

### בדיקה מקומית

משורש המאגר, עם Bun ו־Node 22.18 ומעלה, מריצים את הפקודות הבאות.

```sh
bun install --frozen-lockfile --filter learning-server
cd apps/learning-server
bun run check
bun test test/media
bun run test
node --experimental-strip-types test/media/r2.ts
```

[תרחיש משותף](../../test/media/contract.ts) מפעיל את נתיבי המדיה, התוכן וההקצאה מול תיקייה זמנית ומול [Worker בדיקה עם R2 ב־Miniflare](../../test/media/r2.ts). אחסון האוספים בתרחיש הוא בזיכרון והזהויות סינתטיות. התרחיש בודק גם קובץ מעל מגבלת ה־JSON, כתיבה מותנית, תחומי גישה, החלפת גרסה, פגיעה בקובץ וכותרת עתידית או חסרת גרסה. התרחיש משווה את הבתים באחסון אחרי דחיית הקריאה והפרסום. [בדיקות מקומיות](../../test/media/local.test.ts) מכסות גם פתיחה מחדש, תחרות וכשל אחסון. [בדיקות קלט](../../test/media/validation.test.ts) מכסות קטיעה, תוכן שאינו מתאים לסוג המוצהר, נתוני גודל שגויים וסיווג הפניות.

בדיקת הטיפוסים עברה בבסיס ואחרי השינוי. שמונה בדיקות המדיה עברו. בכלל בדיקות השרת עברו 22 ובדיקת PostgreSQL דולגה בהיעדר `LG_TEST_POSTGRES`. בדיקת R2 הסתיימה ב־`Private media / R2 / workerd OK`. פענוח הדגימות אחרי עיבוד נבדק גם באמצעות FFmpeg. לא בוצעה גישה לענן או בדיקה בשני לקוחות בשלב זה.

### חיבור לשרת

החיבור הבא מדגים את סדר הרישום שב[שרת הבדיקה](../../test/media/server.ts). יש לספק את `authenticate` של השרת ואת מאגרי התוכן והמעקב שלו. הגנת המקור והמושב של המעטפת צריכה לחול גם על נתיבי המדיה. רושמים אותם לפני שכבת הגבלת ה־JSON של `createApi` כדי לאפשר קבצים מעל 128 KiB.

```ts
import { Hono } from 'hono';
import { createMediaApi } from './media';
import { localMediaStore } from './media/local';
import { createApi } from './api';
import { services } from './service';

const store = localMediaStore(privateDirectory);
const media = createMediaApi({
  store, authenticate, now: Date.now, readContent: services(stores).read
});
const app = new Hono()
  .route('/', media.app)
  .route('/', createApi({ ...stores, authenticate, media: media.mediaPolicy }));
```

- ב־Bun מגדירים ל־[localMediaStore](../../../../packages/platform-storage/src/media/local.ts) תיקייה פרטית ייעודית מחוץ לשורש סטטי, במערכת קבצים התומכת בקישורים קשיחים. הספק כותב קובץ זמני עם הרשאות `0600`, מסנכרן וסוגר, ואז יוצר קישור בשם הסופי רק אם השם פנוי.
- ב־Worker טוענים תחילה את `worker-config` של ArkType ומייבאים את `r2MediaStore` מתוך `./media`. מעבירים `r2MediaStore(env.MEDIA)` עם קישור לדלי פרטי, בלי לייבא את הספק המקומי. [המתאם](../../../../packages/platform-storage/src/media/r2.ts) משתמש ב[כתיבה מותנית של R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/#conditional-operations). שני הספקים משתמשים באותו מבנה בתים ומפתח.
- בעת פרסום והקצאה קוראים ל־`mediaPolicy(actor, scope, ref, kind)` עבור כל הפניה בתוצר הסופי. מעבירים `'image'` עבור `word.image` ו־`'audio'` עבור כל `item.audio`. הארגומנט הרביעי אופציונלי לתאימות. בהיעדרו נבדקים ההרשאות, הספק, המפתח, הגרסה ותקינות האובייקט בלבד. החיבור ל־`service.ts` ולנקודות הכניסה נעשה בשלב שילוב השרת.

### זרימת קבלה

נסמן את `/v1/workspaces/:workspace` בתור `W` ואת `W/learners/:learner` בתור `L`.

1. מורה עם `library.publish` שולח `POST W/media` לכל קובץ בנפרד, עם גוף בינרי ו־`Content-Type` מדויק. מקבלים `{ok:true,value:{provider:"private",key,version}}`. לתצוגה מקדימה קוראים עם `library.read` ל־`GET W/media/:key/:version`.
2. מציבים את `value` בשדה המתאים ושולחים `PUT W/content/words` עם `expectedRevision: 0` ושלושה פריטי מילה. נדרשות קריאת ספרייה והרשאת פרסום ביעד. בשיוך לתלמיד שולחים `POST L/content/words/assign` עם `{"schemaVersion":1,"expectedRevision":0,"source":{"id":"words","revision":1}}`.
3. המכשיר שולח הרשאת מכשיר בלבד, קורא `GET L/content/words?revision=1` ומבקש `GET L/media/:key/:version?contentId=words&revision=1` עבור כל הפניה. הגרסה בשאילתה היא של האוסף האישי. נדרשת `content.read` לאותו תלמיד. השרת בודק שההפניה בתפקיד הנכון בגרסה המדויקת. קובץ שטרם הוקצה, קריאת ספרייה ממכשיר וגישה בהרשאת סיכום בלבד נדחים. התשובות מסומנות `private, no-store`, `nosniff` ו־`same-origin`.
4. מעלים תמונה אחרת, מפרסמים ומקצים מחדש עם הגרסאות הצפויות הנוכחיות. התמונה הראשונה עדיין זמינה דרך הגרסה האישית הראשונה. בקשה לאותה תמונה עם גרסה 2 תידחה אם הוחלפה בכל הפריטים.

### גרסאות וגבולות

| מבנה | גרסה וקריאה | מסלול שדרוג |
| --- | --- | --- |
| מטא־נתונים ותיאור הבינרי | [metadataV1](../../../../packages/learning-platform/src/media/schemas/v1.ts) עם `schemaVersion: 1`. הקורא `readMetadata` בודק קלט לא ידוע לפי `metadataFormat` גם בכתיבה וגם בקריאה | אין פורמט ישן. שומרים את סכמת 1 ומוסיפים סכמה וצעד טהור מאומת בגרסה הבאה. גרסה חסרה, עתידית או פגומה חוסמת שימוש ללא כתיבה |
| מעטפת הקובץ | [media-v1](../../../../packages/platform-storage/src/media/store.ts) כוללת אורך כותרת ב־4 בתים בסדר גדול, כותרת JSON ב־UTF-8 עד 2,048 בתים ואת הקובץ. מפתח האחסון כולל סביבה, מזהה וגרסה | כל העלאה מקבלת UUID וגרסת SHA-256 של המעטפת כולה. מאמתים גרסה, מפתח, סביבה וגודל בקריאה. בהחלפת ספק מעתיקים ללא שינוי ומאמתים קריאה מול אותה הפניה. אין טבלת SQL נפרדת |
| הפניה מקוננת בכרטיס | `provider`, `key`, `version` בבעלות סכמת האוסף | גרסת האוסף האישי, גרסת הקובץ וגרסת הסכמה עצמאיות. עדכון כרטיס משאיר את הקובץ הקודם עבור גרסאות קיימות |

גבולות המימוש הראשוני הם 5 MiB לקובץ גם בהזרמה, עד 8,192 פיקסלים בציר ועד 16,777,216 פיקסלים לתמונה, ועד 120 שניות לשמע. נתמכים `image/png`, `image/jpeg`, `audio/wav` מסוג PCM בערוץ אחד או שניים ו־`audio/mpeg` מסוג Layer III. נבדקים מבנה וממדים או משך, ומוסרות תגיות כגון EXIF ו־ID3. כיוון תמונה שתלוי ב־EXIF עשוי להשתנות. האימות מבני ואינו כולל פענוח מלא או סריקת נוזקות. יש להשתמש רק בקבצים מורשים לשיתוף בספרייה הרלוונטית. אין מדיניות מחיקה אוטומטית או מכסה מצטברת לסביבה במודול זה.

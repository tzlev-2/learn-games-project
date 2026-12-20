# ערכת מעקב למידה

החבילה מספקת שירות מעקב, מתאמי אחסון וממשק מורה ב־Svelte 5. היא תלויה ב־`learning-core` לחישובים. אין תלות במשחק מסוים או בקיט המחזקים.

## הרצת הדוגמה

משורש המאגר, אחרי `bun install --frozen-lockfile`, מריצים `bun run --filter learning-kit demo`. אפשר להריץ גם מתוך תיקיית החבילה באמצעות `bun run demo`. לבנייה מריצים `bun run build:demo` בתיקיית החבילה. לבדיקות הליבה והשירות מריצים משורש המאגר `bun test packages/learning-core/test packages/learning-kit/test`.

מסך הנגינה משתמש בפרופיל הדגמה בלבד. מפעילים מעקב בתפריט, מאזינים לדוגמה ומנגנים 1, 3, 5, 2. מחזיקים כל מקש 400 אלפיות השנייה ומתחילים את התו הבא אחרי 600 אלפיות השנייה מתחילת הקודם. כל רצף מלא הוא תרגול נפרד. הסטייה המותרת בדוגמה היא 180 אלפיות השנייה. הליבה משווה תווים חד־קוליים לפי מיקומם ברצף ומתעלמת מהשהיית ההתחלה.

## שילוב במשחק

מוסיפים את `learning-kit` כתלות `workspace:*`. ב־SvelteKit יש לכלול את שתי חבילות המקור ב־`ssr.noExternal` ולהחריג אותן מ־`optimizeDeps`, כמוצג בהגדרות Vite של משחקי האותיות והלוטו.

```ts
import { createLearningTracker } from 'learning-kit/tracker';

export const tracker = createLearningTracker({
  gameId: 'matching',
  skillId: 'visual-matching',
  learner: () => activeLearner(), // מחזיר מזהה ושם, או undefined
  onProfileChange: (refresh) => subscribeToLearner(refresh)
});
```

מפעילים את השירות בדפדפן. במסך ההגדרות מציגים את הרכיב המשולב. הוא טוען את הפרופיל ונרשם לשינויים עד לסגירתו.

```svelte
<script lang="ts">
  import { LearningPanel } from 'learning-kit';
  import { tracker } from './learning';
</script>

<LearningPanel {tracker} />
```

לשילוב נפרד של `LearningSettings` ושל `LearningReport` יש לקרוא ל־`onMount(() => tracker.connect())` ברכיב האב. אפשר גם לייבא את `SessionHistory`, `MistakesTable` ואת `ProgressChart` בנפרד.

```ts
const session = tracker.startSession();
const question = session.startQuestion({ target, board, context });
await question.recordAttempt({ id: selected.id, display: selected.label, correct });
```

לכל פריט יש `id` יציב ו־`display` לתצוגה. ניסיונות חוזרים שייכים לאותה שאלה. כשלא מספקים `correct` ההצלחה נקבעת לפי זהות הפריטים. את התוצאה במשחק התאמה קובע המשחק, ואפשר להעביר גם את משך התגובה ב־`elapsedMs`. פעילות ללא לוח יכולה להשמיט את `board` ו־`voice`. בדוגמת הפסנתר מועברים `expectedNotes` בשאלה ו־`notes` בניסיון. להשוואה משתמשים ב־`compareSequence` מחבילת הליבה.

המעקב כבוי כברירת מחדל. כל מפתח ברירת מחדל מפריד בין משחק, מיומנות ופרופיל. נשמרות עד 500 שאלות שנענו ב־IndexedDB בדפדפן הנוכחי. אין סנכרון שרת. מזהה הפרופיל צריך להיות יציב ונפרד לכל תלמיד. יש למחוק היסטוריה בנפרד לפני הסרת פרופיל. לבדיקות אפשר להזריק `memoryStorage()`, שעון ומחולל מזהים. מתאם אחסון חדש נדרש לממש עדכון אטומי. במקרה כשל הממשק מציג אזהרה והמשחק ממשיך.

תרגול חוזר הוא אפשרות מפורשת. המשחק מסמן `adaptive: true`, קורא את ההיסטוריה דרך `currentHistory()` ובוחר יעד באמצעות `recommendTarget` או `planReview` בהתאם לאילוצי התוכן. שתי הצלחות רצופות בניסיון הראשון באותם תנאים מסירות פריט מהתור. זהו כלל תרגול בלבד.

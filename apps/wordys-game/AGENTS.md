You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.

---

# wordys-game

**מה זה:** תרגול מילים — היררכיה Shelf → Boxes → Cards.

**סטטוס:**
- ✅ אוספי ברירת המחדל (`defaultShelves`) משותפים לשרת ולאזור המורה, ב־`packages/learning-platform/src/defaults/words.ts`. מכשירים ודיווחים נצמדים לגרסה, ולכן **שינוי מילה מחייב גרסה חדשה** (`docs/device.md`)
- ✅ **קומפוננטות הקיט + theme `wordys`** — מסך פתיחה, כפתורים, סאונד והקראה מהקיט (`docs/walkthrough.md`, 2026-11-19)
- ⚠️ מחרוזות עברית hardcoded — חלקית: הקוד שעבר מיגרציה משתמש ב-`src/lib/services/language.ts`; מסכי ה-admin, כרטיסי המדפים ושאר המשחק עוד לא

**הפניות:**
- כל כללי הקוד: `../../docs/coding-conventions.md`
- design spec מכשירים: `../../docs/design-specs.md`
- תיעוד: `docs/walkthrough.md`


## קהלי הממשק — תחולת כללי העיצוב

- מסכי המשחק ב־`/game/**` מיועדים לתלמיד: משוב ברור, מיקומי מקלדת מוכרים ותצוגה מותאמת לתרגול. שורות המקלדת נשמרות גם במסך צר; אין יעד גורף לגודל כל מקש שמבטל את המבנה.
- `admin/**` מיועד לצוות: טפסים, הגדרות, בחירת מקור מחזק, ניהול מדפים/קופסאות וכרטיסים וזרימות העריכה. חלים בו כללי עיצוב רגילים של כלי עבודה: צפיפות סבירה, פקדים קומפקטיים לפי תפקידם והסברים גלויים. אין להעתיק אליו אוטומטית את טבלת גדלי התלמיד שב־`docs/game-design-rules.md` — לא 70px, לא 48px ולא טקסט 24px לכל פקד. שומרים label, מצב, מקלדת, מיקוד נראה, הודעות שגיאה ויכולת עבודה במסך צר.
- `/select` ומסך הקופסאות הם כניסה משותפת דרך כרטיסי תוכן; הכרטיסים נשארים נוחים לזיהוי ולבחירה. במסך בחירת הכרטיסים `/select/[shelfId]/[boxId]`, פעולות "בחר הכל", "נקה בחירה" ומוני הזמינות הם כלי הכנת התרגול לצוות ולכן קומפקטיים. כרטיסי התוכן נשארים חזותיים, ופעולת התחלת המשחק נשארת מובחנת במידות הקרובות למקור. עצם הימצאות מסך מחוץ ל־`admin` אינה מחילה עליו אוטומטית סולם תלמיד או סולם צוות.
- תיקון צפיפות נשאר בתחום Wordys; אין לשנות tokens או primitives משותפים לכל המשחקים לצורך זה. יש לבדוק את שני הקהלים בנפרד ובצילומי לפני/אחרי, לצד בדיקות הזרימה והשמירה.

# יומן פיתוח — read-faster

## 2026-12-20 16:12 IST — חיבור מעקב הלמידה

במסך הגדרות התרגול בוחרים כינוי מקומי ומפעילים מעקב. נרשמות הצגות מילים, בקשות תמונה, חשיפות חוזרות של הכתב וסיום סט. אין הסקת דיוק קריאה מלחיצה. התמונות אינן כלולות בעותק המקומי ולכן בקשה לתמונה יכולה להירשם גם אם לא נטענה.

## 2026-12-02 — רקע אטום מתחת לגרדיאנט, ללא פריסת ייצור

ב־Fully, הגרדיאנט החלקי במעטפת מעל html/body שקופים עלול לחשוף את טאב הפורטל שמתחתיו. נוסף `background-color: #fff` ל־html ול־body ב־`src/app.css`. הגרדיאנט, המידות והתוכן נשארו ללא שינוי. הבסיס הוא `5c6f7c34465116b3156cd4167c0eeef61dcd8dfe`; הקומיט מיועד רק לענף `platform/games-integration`. אין פריסה ל־Vercel ואין מיזוג ל־dev/main.

### אימות מקומי

- בנייה לפני ואחרי: exit 0 עם adapter-vercel, ללא הפעלת deploy.
- `bun run check` לפני ואחרי: exit 1, **פלט זהה בבתים** — שלוש שגיאות קיימות וחמש אזהרות. השגיאות: `vite.config.ts` מייבא defineConfig ללא טיפוס test; `page.svelte.test.ts` חסר טיפוס matcher של `toBeInTheDocument`; `practice/+page.svelte` משייך Timeout ל־number. הן מחוץ לתיקון הרקע ולא נערכו.
- preview של הבנייה המקומית ב־`/welcome`, 1280×800: צילום רגיל לפני/אחרי זהה בבתים ובפיקסלים; כל המידות והגרדיאנט זהים. ללא pageerror.
- בלכידת `omitBackground:true`, לפני: 837,722 פיקסלים עם alpha קטן מ־255 (מינימום 64); אחרי: כל הפיקסלים alpha=255. זו בדיקת שקיפות בקנבס של דפדפן הבדיקה, לא טענה לפריסת הקוד ב־Fully/ייצור.
- מקור המוצר ששונה: CSS בלבד; לא נערך Svelte ולא נוספו בדיקות יחידה שמחקות את המימוש.

### בדיקת ששת המשחקים ב־Fully

נלחצו קישורי המשחקים מתוך פורטל האינטגרציה ב־Fully 1.61.3-emm, במכשיר `10.90.90.9` בלבד, עם bridge אמיתי וללא override של מסך. כל לחיצה יצרה טאב משחק חדש (0 פורטל, 1 משחק); כל טאב שנוצר בבדיקה נסגר, ובסיום נשאר רק הפורטל. בכל השישה body אטום (`oklch(0.967 0.003 264.542)` ללא alpha), הגרדיאנט מכסה את המסך, ובצילום ADB שנצפה בפועל הפורטל אינו משתקף. הבדיקה מכסה את מסך הפתיחה/הנחיתה שהקישור פותח.

| משחק | טאב חדש | רקע שקוף | צילום |
|---|---|---|---|
| תרגול סיסמה | כן | לא | [צילום Fully](https://drive.google.com/file/d/1QB8Dzsdti85cdV7d0OSMNEKTSfxtsSK0/view?usp=drivesdk) |
| איפה האות | כן | לא | [צילום Fully](https://drive.google.com/file/d/1mUs2Zb3A3Dg0xBHbTdvyxq9C1cNri1Kw/view?usp=drivesdk) |
| לוטו | כן | לא | [צילום Fully](https://drive.google.com/file/d/1VyXpFNBKQ9ki7O3R3H0cs7KLyfbWKiXh/view?usp=drivesdk) |
| מיון כרטיסים | כן | לא | [צילום Fully](https://drive.google.com/file/d/1eSEoueHaQfDC5kbEsFVuL6gB8S4jV8_H/view?usp=drivesdk) |
| רכבת החיבור | כן | לא | [צילום Fully](https://drive.google.com/file/d/1dAfcWW5x3-6stogcU1Q0SH1XX2CXGtgJ/view?usp=drivesdk) |
| Wordys | כן | לא | [צילום Fully](https://drive.google.com/file/d/1aSi04hbzeC_oXK07bxF92cDaZzKOUOQd/view?usp=drivesdk) |

**ממצא נפרד:** כל הקישורים הפנימיים בפורטל מוגדרים `target="_blank"` ב־`apps/main/src/routes/+page.svelte`. לכן דרישת אותו טאב אינה מתקיימת. קוד הפורטל והגדרות Fully לא שונו במשימה זו. ההמשך המוצע הוא להסיר target חדש רק מהקישורים הפנימיים `/games/*` ולהתאים את טקסט הלשונית/הנגישות; שינוי כזה ממתין לאישור ההורה.

לא היה טאב read-faster ברשימת Fully בתחילת המדידה; היו רק פורטל ו־WebView אוברליי נפרד. בסיום REST מאשר `currentPage` ו־`startUrl` של פורטל האינטגרציה, Fully בחזית ו־deviceOwner. אין מגע ב־10.90.90.18, הגדרות סיבוב, שירותים או חומת אש.

### קטלוג צילומים

הצילומים נשמרו כקבצים בודדים ב־AgentsBackup, בתיקיית המשימה `read-faster-opaque`, ואומתו מול bytes ו־MD5 של Drive; SHA-256 מקומי להלן. אין שינוי שיתוף. חיבור Google Drive של התוסף דרש אימות מחדש; נעשה שימוש במסלול `gog` המתועד של `portal@tzlev.com`.

| נתיב לוגי בתיקיית המשימה | קובץ Drive | SHA-256 |
|---|---|---|
| `read-faster-opaque/find-letter-fully.png` | [צילום](https://drive.google.com/file/d/1mUs2Zb3A3Dg0xBHbTdvyxq9C1cNri1Kw/view?usp=drivesdk) | `d9b8d94f1de942f492fe32a735f81b22408af7c293cc7418fd7d2ffad0e306d4` |
| `read-faster-opaque/fully-final-portal.png` | [צילום](https://drive.google.com/file/d/1WHxyVFcc6usJX1IScJ_dELVrLnmswvCM/view?usp=drivesdk) | `54e989dbd681dd4d5cc75b8717cb1e983baeef4a738d396c75ec1b4dfcf470a7` |
| `read-faster-opaque/lotto-fully.png` | [צילום](https://drive.google.com/file/d/1VyXpFNBKQ9ki7O3R3H0cs7KLyfbWKiXh/view?usp=drivesdk) | `1eaefb4448a107c76c477b195d2f9e2aee153931c0e570e57135a0f5ef78c99d` |
| `read-faster-opaque/passcode-fully.png` | [צילום](https://drive.google.com/file/d/1QB8Dzsdti85cdV7d0OSMNEKTSfxtsSK0/view?usp=drivesdk) | `6ffb4894d486309aa45e46e0b912a95ac0765a8dd42aa5f9ca31bef8645d57d6` |
| `read-faster-opaque/read-faster-after-normal.png` | [צילום](https://drive.google.com/file/d/1vhUi65JZ0FJzRWn0uOsKzdPqvMpn4La-/view?usp=drivesdk) | `247effa3ac6e875c0c66ab02ebb487e292d85a8fed3f2fc12c27a07cfaf2e3e1` |
| `read-faster-opaque/read-faster-after-transparent.png` | [צילום](https://drive.google.com/file/d/1RS4iLMkEBAoufVuo0w3JfZSBWMvmBk9c/view?usp=drivesdk) | `247effa3ac6e875c0c66ab02ebb487e292d85a8fed3f2fc12c27a07cfaf2e3e1` |
| `read-faster-opaque/read-faster-before-normal.png` | [צילום](https://drive.google.com/file/d/1WiRqWluOKr5GpS7SJ6HlyPoWfutpmXY_/view?usp=drivesdk) | `247effa3ac6e875c0c66ab02ebb487e292d85a8fed3f2fc12c27a07cfaf2e3e1` |
| `read-faster-opaque/read-faster-before-transparent.png` | [צילום](https://drive.google.com/file/d/14hKvlr3NswVGj0OsD2Ot3U7ef68qTs5e/view?usp=drivesdk) | `30e2aa7bfab389627c5cd75523424eae2236839597e6e01c3dd0e592f2f4a651` |
| `read-faster-opaque/sort-cards-fully.png` | [צילום](https://drive.google.com/file/d/1eSEoueHaQfDC5kbEsFVuL6gB8S4jV8_H/view?usp=drivesdk) | `c2782877cac92a711faa38a976e18b45e8c7c8d100eda7bf4d2221795934813c` |
| `read-faster-opaque/train-addition-fully.png` | [צילום](https://drive.google.com/file/d/1dAfcWW5x3-6stogcU1Q0SH1XX2CXGtgJ/view?usp=drivesdk) | `a8604ca6c8e59bc6c0e203b42fca1f0a355a85a387778eb9ad76876e82c4911b` |
| `read-faster-opaque/wordys-fully.png` | [צילום](https://drive.google.com/file/d/1aSi04hbzeC_oXK07bxF92cDaZzKOUOQd/view?usp=drivesdk) | `517328380103dc9672d87239d131bcce8a69d8c2bd2cb59e0c6778cd4cccf4c1` |

הראיות הטקסטואליות וההרנסים: `/home/user/projects/orchestrator-tasks/learn-games-integration-20261125/read-faster-opaque/` — `validation.json`, `local-comparison.json`, `games-native.json`, `drive-evidence.json` והלוגים. המשאבים הזמניים, התלויות, תוצרי הבנייה והצילומים המקומיים מיועדים לניקוי לאחר אימות ההעלאה והקומיט; הראיות נשמרות ב־Drive. שער 3 נשאר סגור.

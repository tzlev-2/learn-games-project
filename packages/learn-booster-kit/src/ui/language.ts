export const language = {
    settings: {
        title: "הגדרות",
        back: "חזרה",
        returnToGames: "חזרה לעמוד המשחקים",
        game: "הגדרות המשחק",
        booster: "הגדרות המחזק",
        scope: "שינוי בהגדרות המשחק יחול על:",
        boosterProfile: (name: string) => `הגדרות המחזק (של ${name})`,
        saved: "נשמר",
        saveError: "שמירת ההגדרות נכשלה. הטיוטה נשמרה במסך; נסו שוב.",
        general: "ברירת מחדל לכל הפרופילים",
        profile: (name: string) =>
            name.startsWith("פרופיל ") ? `רק ל${name}` : `רק לפרופיל ${name}`,
        clearAll: "החזר הכול לברירת המחדל",
        overridden: "מותאם לפרופיל",
        overriddenProfile: (name: string) =>
            name.startsWith("פרופיל ")
                ? `מותאם ל${name}`
                : `מותאם לפרופיל ${name}`,
        clearField: "חזור לברירת המחדל",
        clearFieldLabel: "חזור להגדרת ברירת המחדל של כל הפרופילים",
        resetError: "ביטול ההתאמה נכשל. נסו שוב.",
    },
    booster: {
        title: "הגדרות המחזק",
        rewardType: "סוג פרס",
        video: "וידאו",
        app: "אפליקציה",
        site: "אתר",
        rewardHelp: "וידאו, אפליקציה או אתר לאחר הצלחה",
        duration: "משך החיזוק (שניות)",
        durationHelp: "זמן הצגת המחזק לפני החזרה למשחק",
        turns: "תורות עד למחזק",
        turnsHelp: "מספר ההצלחות הנדרשות לפרס",
        source: "מקור הווידאו",
        local: "תיקייה מקומית",
        sourceHelp: "בחרו מאיפה ייטענו הסרטונים",
        folder: "קישור לתיקייה",
        folderPlaceholder: "הדביקו קישור שיתוף",
        folderHelp: "התיקייה צריכה להיות משותפת או ציבורית",
        hideProgress: "הסתר את פס ההתקדמות",
        hideProgressHelp: "כאשר המד מסיח את הדעת",
        preview: "הצגת דוגמה",
        previewHelp: "בדיקת סוג הפרס ומשך ההצגה",
        siteUrl: "כתובת אתר המחזק",
        siteHelp: "כתובת האתר שייפתח לאחר הצלחה",
        appName: "שם האפליקציה",
        packageName: "Package Name",
        loadingApps: "טוען את רשימת האפליקציות...",
        noApps: "לא נמצאו אפליקציות זמינות במכשיר",
        appHelp: "בחרו אפליקציה מותקנת או הזינו את שם החבילה",
        overlay: "טיימר אוברליי",
        version: "גרסה",
    },
    profiles: {
        defaultName: "פרופיל ברירת מחדל",
        title: "ניהול פרופילים",
        description: "שמרו והחילו הגדרות שונות לכל תלמיד או תרחיש.",
        immediateDescription: "המחזק נשמר תמיד לפרופיל הפעיל.",
        show: "הצג פרופילים",
        showChoice: "הצג בחירת פרופיל",
        help: "הגדרות נפרדות לכל תלמיד",
        select: "בחירת פרופיל:",
        current: "פרופיל פעיל:",
        currentCompact: "פרופיל פעיל",
        active: " (פעיל)",
        empty: "עדיין אין פרופילים שמורים. צרו פרופיל חדש כדי להתחיל.",
        unsaved:
            'בוצעו שינויים בפרופיל הפעיל שטרם נשמרו. לחצו על "שמור לפרופיל הנוכחי" כדי לשמור.',
        confirmSwitch:
            "בוצעו שינויים בפרופיל הפעיל שטרם נשמרו. להמשיך בכל זאת?",
        apply: "החל פרופיל",
        save: "שמור לפרופיל הנוכחי",
        create: "פרופיל חדש",
        delete: "מחק פרופיל",
        suggestedName: (number: number) => `פרופיל ${number}`,
        promptName: "תנו שם לפרופיל החדש:",
        confirmDelete: (name: string) =>
            `למחוק את "${name}"? הפעולה אינה הפיכה.`,
        error: "פעולת הפרופיל נכשלה. נסו שוב.",
    },
} as const;

/** מתרגם רק את שם ברירת המחדל הישן בתצוגה, בלי לשנות את הפרופיל השמור. */
export function getProfileDisplayName(name: string): string {
    return name === "Default Profile" ? language.profiles.defaultName : name;
}

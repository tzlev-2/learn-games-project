import { storedBatch, storedPublication } from '../../schemas/v1';

// המבנים הפנימיים נשארו בגרסת התעבורה הראשונה. הפריטים, האירועים והמטענים
// מקבלים את גרסת ההורה שלהם. כללי הפעילות נבדקים בנפרד אחרי הקריאה.
export { batch, publication } from '../../schemas/v1';

// המעטפות שפורסמו כללו מקור וזמן קליטה בלבד לצד הערך. משאירים את אימות
// הערך לקורא שלו כדי שגרסה פנימית עתידית תדווח במפורש.
export const legacyBatch = storedBatch.merge({ '+': 'reject', value: 'unknown' });
export const legacyPublication = storedPublication.merge({ '+': 'reject', value: 'unknown' });

export const batchEnvelope = legacyBatch.merge({ '+': 'reject', schemaVersion: '1' });
export const publicationEnvelope = legacyPublication.merge({ '+': 'reject', schemaVersion: '1' });

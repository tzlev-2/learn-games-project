import { readDocument, type DocumentResult } from 'learning-core/document';
import { learnerExportV1 } from './v1';

export { learnerExportV1 };
export type LearnerExport = typeof learnerExportV1.infer;

/** הגרסה הראשונה של קובץ התלמיד. אין פורמט קודם ללא מספר שאפשר לשדרג בבטחה. */
export function readLearnerExport(raw: unknown): DocumentResult<LearnerExport> {
  return readDocument(raw, { version: 1, schema: learnerExportV1 });
}

import { readDocument, type DocumentResult } from 'learning-core/document';
import * as v1 from './schemas/v1';

export type StoredBatch = typeof v1.batchEnvelope.infer & { value: typeof v1.batch.infer };
export type StoredPublication = typeof v1.publicationEnvelope.infer & {
  value: typeof v1.publication.infer;
};

/** קורא אצווה שמורה ומאמת בנפרד את גרסת האצווה שבתוכה. */
export function readStoredBatch(raw: unknown): DocumentResult<StoredBatch> {
  const envelope = readDocument(raw, {
    version: 1,
    schema: v1.batchEnvelope,
    legacy: [{ schema: v1.legacyBatch, upgrade: (old) => ({ ...old, schemaVersion: 1 }) }]
  });
  if (!envelope.ok) return envelope;
  const batch = readDocument(envelope.value.value, { version: 1, schema: v1.batch });
  if (!batch.ok) return batch;
  const { gameId, skillId, events } = batch.value;
  if (gameId === 'find-letter-game' && skillId === 'letter-recognition') {
    for (const { type, data } of events) {
      // הכללים המלאים נבדקים בפעילות. כאן מבדילים בין גרסה לא מוכרת למסמך פגום.
      const version = data.boardVersion;
      if (type !== 'question.attempt' || version === undefined || version === 1) continue;
      const future = typeof version === 'number' && Number.isSafeInteger(version) && version > 1;
      return { ok: false, reason: future ? 'future' : 'invalid' };
    }
  }
  return { ...envelope, value: { ...envelope.value, value: batch.value } };
}

/** קורא פרסום שמור בלי לשנות את גרסת התוכן או את ההפניה למקור. */
export function readStoredPublication(raw: unknown): DocumentResult<StoredPublication> {
  const envelope = readDocument(raw, {
    version: 1,
    schema: v1.publicationEnvelope,
    legacy: [{ schema: v1.legacyPublication, upgrade: (old) => ({ ...old, schemaVersion: 1 }) }]
  });
  if (!envelope.ok) return envelope;
  const publication = readDocument(envelope.value.value, { version: 1, schema: v1.publication });
  return publication.ok
    ? { ...envelope, value: { ...envelope.value, value: publication.value } }
    : publication;
}

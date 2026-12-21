import { readDocument } from 'learning-core/document';
import { fail, ok, type Result } from '../../contracts';
import { v1 } from '../schemas/v1';

export const identitySchemas = { 1: v1 } as const;
export type Entity = keyof typeof v1;
export type Document<K extends Entity = Entity> = (typeof v1)[K]['infer'];

/** לכל סוג מסמך היסטוריה נפרדת. אין פורמט ישן חסר מספר בתחום זה. */
export function readIdentity<K extends Entity>(entity: K, input: unknown): Result<Document<K>> {
  const schema = identitySchemas[1][entity];
  // TypeScript אינו משמר את הקשר בין המפתח הגנרי לתוצאת בדיקת האיחוד.
  const result = readDocument(input, {
    version: 1,
    schema: { allows: (raw: unknown): raw is Document<K> => schema.allows(raw) }
  });
  if (!result.ok) return fail(result.reason === 'future' ? 'unsupported' : 'corrupt');
  return ok(result.value);
}

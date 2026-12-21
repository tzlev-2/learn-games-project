import { fail, ok, type Result } from '../../contracts';
import { v1 } from '../schemas/v1';

export const identitySchemas = { 1: v1 } as const;
export type Entity = keyof typeof v1;
export type Document<K extends Entity = Entity> = (typeof v1)[K]['infer'];

/** לכל סוג מסמך היסטוריה נפרדת. אין פורמט ישן חסר מספר בתחום זה. */
export function readIdentity<K extends Entity>(entity: K, input: unknown): Result<Document<K>> {
  if (
    !input ||
    typeof input !== 'object' ||
    !('schemaVersion' in input) ||
    !Number.isSafeInteger(input.schemaVersion)
  )
    return fail('corrupt');
  if (input.schemaVersion !== 1) return fail('unsupported');
  const schema = identitySchemas[1][entity];
  // TypeScript אינו משמר את הקשר בין המפתח הגנרי לתוצאת בדיקת האיחוד.
  return schema.allows(input) ? ok(input as Document<K>) : fail('corrupt');
}

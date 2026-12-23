import { readDocument } from 'learning-core/document';
import { fail, ok, type Result } from '../../contracts';
import { learnerV2, v1 } from '../schemas/v1';
import { pairingV2 } from '../schemas/pairing-v2';
import { privacyV1 } from '../schemas/privacy-v1';

export type Privacy = typeof privacyV1.infer;

/** מסמך נפרד שאינו נגיש דרך get או write הכלליים של הזהויות. */
export function readPrivacy(input: unknown): Result<Privacy> {
  const result = readDocument(input, { version: 1, schema: privacyV1 });
  if (!result.ok) return fail(result.reason === 'future' ? 'unsupported' : 'corrupt');
  return ok(result.value);
}

export const identitySchemas = { 1: v1, 2: { pairing: pairingV2, learner: learnerV2 } } as const;
const current = { ...v1, ...identitySchemas[2] };
export type Entity = keyof typeof v1;
export type Document<K extends Entity = Entity> = (typeof current)[K]['infer'];

/** לכל סוג מסמך היסטוריה נפרדת. אין פורמט ישן חסר מספר בתחום זה. */
export function readIdentity<K extends Entity>(entity: K, input: unknown): Result<Document<K>> {
  const latest = current[entity];
  // TypeScript אינו משמר את הקשר בין המפתח הגנרי לתוצאת בדיקת האיחוד.
  const schema = { allows: (raw: unknown): raw is Document<K> => latest.allows(raw) };
  const result =
    entity === 'pairing'
      ? readDocument(input, {
          version: 2,
          // לצימוד ישן נשמר מועד הפקיעה המקורי, גם אם מדיניות הפריסה השתנתה.
          previous: { 1: v1.pairing },
          steps: { 1: (old: typeof v1.pairing.infer) => ({ ...old, schemaVersion: 2 }) },
          schema
        })
      : entity === 'learner'
        ? readDocument(input, {
            version: 2,
            previous: { 1: v1.learner },
            steps: {
              1: (old: typeof v1.learner.infer) => ({ ...old, schemaVersion: 2, group: null })
            },
            schema
          })
        : readDocument(input, { version: 1, schema });
  if (!result.ok) return fail(result.reason === 'future' ? 'unsupported' : 'corrupt');
  return ok(result.value);
}

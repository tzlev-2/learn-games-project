import * as v1 from '../schemas/v1';
import { fail, ok, type Result } from 'learning-platform';

// היסטוריה נפרדת לכל מסמך. אין מקור מוכר ללא מספר גרסה.
function firstVersion<T>(schema: { allows(raw: unknown): raw is T }) {
  const versions = { 1: schema } as const;
  function read(raw: unknown): Result<T> {
    if (!raw || typeof raw !== 'object' || !('schemaVersion' in raw)) return fail('invalid');
    const version = raw.schemaVersion;
    if (typeof version !== 'number' || !Number.isSafeInteger(version) || version < 1)
      return fail('invalid');
    if (version !== 1) return fail('unsupported');
    return versions[version].allows(raw) ? ok(raw) : fail('invalid');
  }
  return { versions, read };
}

export const records = {
  connection: firstVersion(v1.connection),
  library: firstVersion(v1.library),
  cursor: firstVersion(v1.cursor),
  envelope: firstVersion(v1.envelope)
};

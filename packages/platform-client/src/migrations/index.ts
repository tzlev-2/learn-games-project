import { readDocument } from 'learning-core/document';
import * as v2 from '../schemas/connection-v2';
import * as v1 from '../schemas/v1';
import { fail, ok, type Result } from 'learning-platform';

// היסטוריה נפרדת לכל מסמך. אין מקור מוכר ללא מספר גרסה.
function firstVersion<T>(schema: { allows(raw: unknown): raw is T }) {
  const versions = { 1: schema } as const;
  function read(raw: unknown): Result<T> {
    const result = readDocument(raw, { version: 1, schema: versions[1] });
    if (result.ok) return ok(result.value);
    return fail(result.reason === 'future' ? 'unsupported' : 'invalid');
  }
  return { versions, read };
}

export const records = {
  connection: {
    versions: { 1: v1.connection, 2: v2.connection },
    read(raw: unknown): Result<typeof v2.connection.infer> {
      const result = readDocument(raw, {
        version: 2,
        schema: v2.connection,
        previous: { 1: v1.connection },
        steps: { 1: (old: typeof v1.connection.infer) => ({ ...old, schemaVersion: 2 }) }
      });
      if (result.ok) return ok(result.value);
      return fail(result.reason === 'future' ? 'unsupported' : 'invalid');
    }
  },
  library: firstVersion(v1.library),
  cursor: firstVersion(v1.cursor),
  envelope: firstVersion(v1.envelope)
};

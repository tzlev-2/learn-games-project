import { readDocument, type DocumentResult } from 'learning-core/document';
import * as v3 from '../schemas/connection-v3';
import * as v2 from '../schemas/connection-v2';
import * as queue from '../schemas/queue-v2';
import * as v1 from '../schemas/v1';
import { fail, ok, type Result } from 'learning-platform';
import { connectionFor } from '../model';

function decoded<T>(result: DocumentResult<T>): Result<T> {
  if (result.ok) return ok(result.value);
  return fail(result.reason === 'future' ? 'unsupported' : 'invalid');
}

function queueRecord<A, B>(
  one: { allows(raw: unknown): raw is A },
  two: { allows(raw: unknown): raw is B }
) {
  return {
    versions: { 1: one, 2: two },
    read(raw: unknown) {
      return decoded(
        readDocument(raw, {
          version: 2,
          schema: two,
          previous: { 1: one },
          steps: { 1: (old: A) => ({ ...old, schemaVersion: 2 }) }
        })
      );
    }
  };
}

// היסטוריה נפרדת לכל מסמך. אין מקור מוכר ללא מספר גרסה.
export const records = {
  connection: {
    versions: { 1: v1.connection, 2: v2.connection, 3: v3.connection },
    read(raw: unknown) {
      return decoded(
        readDocument(raw, {
          version: 3,
          schema: v3.connection,
          previous: { 1: v1.connection, 2: v2.connection },
          steps: {
            1: (old: typeof v1.connection.infer) => ({ ...old, schemaVersion: 2 }),
            2: (old: typeof v2.connection.infer) => connectionFor(old.grant, old.tracking)
          }
        })
      );
    }
  },
  library: {
    versions: { 1: v1.library },
    read: (raw: unknown) => decoded(readDocument(raw, { version: 1, schema: v1.library }))
  },
  cursor: queueRecord(v1.cursor, queue.cursor),
  envelope: queueRecord(v1.envelope, queue.envelope)
};

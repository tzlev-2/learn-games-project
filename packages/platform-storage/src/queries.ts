import {
  fail,
  ok,
  readStoredPublication,
  readStoredBatch,
  type Key,
  type RecordVersion,
  type Result
} from 'learning-platform';
import type { Domain } from './migration';

export type Query = (
  sql: string,
  params: (number | string)[]
) => Promise<Record<string, unknown>[]>;
export type Command = { sql: string; params: (string | number)[]; guarded?: string };
export type Commit = (
  commands: Command[],
  projection?: { key: Key; revision: number }
) => Promise<boolean>;
export const byKey = 'workspace_id=? AND learner_id=? AND stream_id=?';
export const args = (key: Key) => [key.workspaceId, key.learnerId, key.id];

export async function safe<T>(operation: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await operation();
  } catch (error) {
    return fail(error instanceof SyntaxError ? 'corrupt' : 'storage');
  }
}

export function records(which: Domain, rows: Record<string, unknown>[]): Result<RecordVersion[]> {
  const values: RecordVersion[] = [];
  for (const row of rows) {
    if (!Number.isSafeInteger(row.revision) || typeof row.payload !== 'string')
      return fail('corrupt');
    const read = which === 'content' ? readStoredPublication : readStoredBatch;
    const value = read(JSON.parse(row.payload));
    if (!value.ok) return fail(value.reason === 'future' ? 'future' : 'corrupt');
    values.push({ revision: Number(row.revision), payload: value.value });
  }
  return ok(values);
}

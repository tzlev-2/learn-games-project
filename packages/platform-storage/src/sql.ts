import {
  ok,
  fail,
  type Head,
  type Key,
  type Scope,
  type RecordVersion,
  type Result,
  type Stores
} from 'learning-platform';
import { tables, type Domain } from './migration';

export type Query = (
  sql: string,
  params: (number | string)[]
) => Promise<Record<string, unknown>[]>;
const byKey = 'workspace_id=? AND learner_id=? AND stream_id=?';
const args = (key: Key) => [key.workspaceId, key.learnerId, key.id];

async function safe<T>(operation: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await operation());
  } catch {
    return fail('storage');
  }
}

export function sqlStores(query: Query): Stores {
  // בדיקת הגרסה וההוספה מתבצעות באותה פקודה. המפתח הייחודי מכריע גם בין שני כותבים במקביל.
  const append = (which: Domain) => (key: Key, expected: number, payload: unknown) =>
    safe(async () => {
      const table = tables[which];
      const rows = await query(
        `INSERT INTO ${table} (workspace_id,learner_id,stream_id,revision,payload)
      SELECT ?,?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM ${table} WHERE ${byKey})=?
      ON CONFLICT (workspace_id,learner_id,stream_id,revision) DO NOTHING RETURNING revision`,
        [...args(key), expected + 1, JSON.stringify(payload), ...args(key), expected]
      );
      return rows.length === 1;
    });
  const list =
    (which: Domain) =>
    (scope: Scope, after = '') =>
      safe(async () => {
        const rows = await query(
          `SELECT stream_id,MAX(revision) AS revision FROM ${tables[which]}
      WHERE workspace_id=? AND learner_id=? AND stream_id>? GROUP BY stream_id ORDER BY stream_id LIMIT 100`,
          [scope.workspaceId, scope.learnerId, after]
        );
        return rows.map((r): Head => ({ id: String(r.stream_id), revision: Number(r.revision) }));
      });
  function read(which: Domain, key: Key, revision?: number) {
    return safe(async () => {
      const rows = await query(
        `SELECT revision,payload FROM ${tables[which]} WHERE ${byKey}
        ${revision === undefined ? '' : 'AND revision=?'}
        ${which === 'content' ? 'ORDER BY revision DESC LIMIT 1' : 'ORDER BY revision'}`,
        [...args(key), ...(revision === undefined ? [] : [revision])]
      );
      return rows.map(
        (r): RecordVersion => ({
          revision: Number(r.revision),
          payload: JSON.parse(String(r.payload))
        })
      );
    });
  }
  return {
    content: {
      list: list('content'),
      publish: append('content'),
      async get(key, revision) {
        const result = await read('content', key, revision);
        return result.ok ? ok(result.value[0] ?? null) : result;
      }
    },
    tracking: {
      list: list('tracking'),
      append: append('tracking'),
      history: (key) => read('tracking', key)
    }
  };
}

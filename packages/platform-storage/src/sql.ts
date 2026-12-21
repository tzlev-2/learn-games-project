import {
  ok,
  fail,
  id,
  readStoredPublication,
  readStoredBatch,
  type Head,
  type Key,
  type Scope,
  type Stores
} from 'learning-platform';
import { tables, type Domain } from './migration';
import { trackingIndex } from './tracking-index';

import { safe, records, byKey, args, type Query, type Command, type Commit } from './queries';
export type { Command } from './queries';

export function sqlStores(
  query: Query,
  commit: Commit,
  backfill = async (commands: Command[]) => {
    for (const command of commands) await query(command.sql, command.params);
  }
): Stores {
  // בדיקת הגרסה וההוספה מתבצעות באותה פקודה. המפתח הייחודי מכריע גם בין שני כותבים במקביל.
  const append = (which: Domain, key: Key, expected: number, payload: unknown): Command => ({
    sql: `INSERT INTO ${tables[which]} (workspace_id,learner_id,stream_id,revision,payload)
      SELECT ?,?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM ${tables[which]} WHERE ${byKey})=?
      ON CONFLICT (workspace_id,learner_id,stream_id,revision) DO NOTHING RETURNING revision`,
    params: [...args(key), expected + 1, JSON.stringify(payload), ...args(key), expected]
  });
  const list =
    (which: Domain) =>
    (scope: Scope, after = '') =>
      safe<Head[]>(async () => {
        const rows = await query(
          `SELECT stream_id,MAX(revision) AS revision FROM ${tables[which]}
      WHERE workspace_id=? AND learner_id=? AND stream_id>? GROUP BY stream_id ORDER BY stream_id LIMIT 100`,
          [scope.workspaceId, scope.learnerId, after]
        );
        const heads: Head[] = [];
        for (const row of rows) {
          if (
            !id.allows(row.stream_id) ||
            !Number.isSafeInteger(row.revision) ||
            Number(row.revision) < 1
          )
            return fail('corrupt');
          heads.push({ id: row.stream_id, revision: Number(row.revision) });
        }
        return ok(heads);
      });
  function read(which: Domain, key: Key, revision?: number) {
    return safe(async () => {
      const rows = await query(
        `SELECT revision,payload FROM ${tables[which]} WHERE ${byKey}
        ${revision === undefined ? '' : 'AND revision=?'}
        ${which === 'content' ? 'ORDER BY revision DESC LIMIT 1' : 'ORDER BY revision'}`,
        [...args(key), ...(revision === undefined ? [] : [revision])]
      );
      return records(which, rows);
    });
  }
  const index = trackingIndex(query, backfill);
  return {
    content: {
      list: list('content'),
      publish: (key, expected, payload) =>
        safe(async () => {
          const document = readStoredPublication(payload);
          if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'invalid');
          const { sql, params } = append('content', key, expected, document.value);
          return ok((await query(sql, params)).length === 1);
        }),
      async get(key, revision) {
        const result = await read('content', key, revision);
        return result.ok ? ok(result.value[0] ?? null) : result;
      }
    },
    tracking: {
      list: list('tracking'),
      resume: index.resume,
      rebuild: index.rebuild,
      append: (key, expected, payload, checkpoint) =>
        safe(async () => {
          const document = readStoredBatch(payload);
          if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'invalid');
          const first = append('tracking', key, expected, document.value);
          if (!checkpoint) return ok(await commit([first]));
          const commands = index.plan(key, expected, document.value.value, checkpoint);
          if (!commands.ok) return commands;
          return ok(await commit([first, ...commands.value], { key, revision: expected + 1 }));
        }),
      history: (key) => read('tracking', key)
    }
  };
}

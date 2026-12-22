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
import { publicationDigests, trackingDigests, workspaceDigest } from './erasure';
import { contentErasure, trackingBlocked, trackingErasure } from './sql-erasure';
import { safe, records, byKey, args, type Query, type Command, type Write } from './queries';
export type { Command } from './queries';

export function sqlStores(
  query: Query,
  write: Write,
  dialect: 'sqlite' | 'postgres' = 'sqlite'
): Stores {
  // בדיקת הגרסה וההוספה מתבצעות באותה פקודה. המפתח הייחודי מכריע גם בין שני כותבים במקביל.
  const append = (
    which: Domain,
    key: Key,
    expected: number,
    payload: unknown,
    guard: Command
  ): Command => ({
    sql: `INSERT INTO ${tables[which]} (workspace_id,learner_id,stream_id,revision,payload)
      SELECT ?,?,?,?,? WHERE (SELECT COALESCE(MAX(revision),0) FROM ${tables[which]} WHERE ${byKey})=?
      AND NOT (${guard.sql})
      ON CONFLICT (workspace_id,learner_id,stream_id,revision) DO NOTHING RETURNING revision`,
    params: [
      ...args(key),
      expected + 1,
      JSON.stringify(payload),
      ...args(key),
      expected,
      ...guard.params
    ]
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
  const index = trackingIndex(query, write);
  const content = contentErasure(query, write, dialect);
  return {
    content: {
      list: list('content'),
      eraseLearner: content.eraseLearner,
      publish: ({ ...key }, expected, payload) =>
        safe(async () => {
          const document = readStoredPublication(structuredClone(payload));
          if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'invalid');
          const workspace = await workspaceDigest(key);
          const digests = JSON.stringify(await publicationDigests(key, document.value.value));
          const [rows] = await write(workspace, [
            append('content', key, expected, document.value, {
              sql: `${content.busy} OR ${content.forbidden}`,
              params: [workspace, digests]
            })
          ]);
          if (rows.length) return ok(true);
          const [state] = await query(
            `SELECT CASE WHEN ${content.forbidden} THEN 'forbidden' WHEN ${content.busy} THEN 'conflict' END AS reason`,
            [digests, workspace]
          );
          if (state.reason === 'forbidden' || state.reason === 'conflict')
            return fail(state.reason);
          return ok(false);
        }),
      async get(key, revision) {
        const result = await read('content', key, revision);
        return result.ok ? ok(result.value[0] ?? null) : result;
      }
    },
    tracking: {
      ...trackingErasure(write),
      list: list('tracking'),
      resume: index.resume,
      rebuild: index.rebuild,
      append: ({ ...key }, expected, payload, checkpoint) =>
        safe(async () => {
          const params = await trackingDigests(key);
          const document = readStoredBatch(payload);
          if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'invalid');
          const commands = checkpoint
            ? index.plan(key, expected, document.value.value, checkpoint)
            : ok([]);
          if (!commands.ok) return commands;
          const first = append('tracking', key, expected, document.value, {
            sql: trackingBlocked,
            params
          });
          const [rows] = await write(params[0], [first, ...commands.value], {
            projection: checkpoint ? { key, revision: expected + 1 } : undefined
          });
          if (rows.length) return ok(true);
          if ((await query(`SELECT 1 WHERE ${trackingBlocked}`, params)).length)
            return fail('forbidden');
          return ok(false);
        }),
      history: (key) => read('tracking', key)
    }
  };
}

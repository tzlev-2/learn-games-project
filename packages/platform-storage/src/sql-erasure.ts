import { fail, id, ok, type Key, type Resource, type Result, type Scope } from 'learning-platform';
import { checkpoints, erased, erasing, erasureGuard, positions, tables } from './migration';
import { args, byKey, safe, type Command, type Query, type Write } from './queries';
import {
  learnerDigest,
  mediaDigest,
  mediaPlan,
  sessionDigest,
  validLearner,
  validSession,
  workspaceDigest,
  type RemoveMedia,
  removeFiles
} from './erasure';

const byLearner = 'workspace_id=? AND learner_id=?';
const blocked = (table: string) => `EXISTS (SELECT 1 FROM ${table} WHERE digest=?)`;
export const trackingBlocked = `EXISTS (SELECT 1 FROM ${erased.tracking} WHERE digest IN (?,?))`;

// אילוץ השלמות מבטל את העסקה גם ב־D1 אם טריגר דילג בשקט על פקודה.
// בדיקה אחרי החזרת האצווה כבר לא תוכל לבטל מחיקה חלקית.
function requireCondition(sql: string, params: Command['params']): Command {
  return { sql: `INSERT INTO ${erasureGuard} (incomplete) SELECT 1 WHERE NOT (${sql})`, params };
}

export function trackingErasure(write: Write) {
  function erase(scope: Scope, session?: { key: Key; expected: number }) {
    return safe(async () => {
      if (!validLearner(scope) || (session && !validSession(session.key, session.expected)))
        return fail('invalid');
      const lock = await learnerDigest(scope);
      const digest = session ? await sessionDigest(session.key) : lock;
      const where = session ? byKey : byLearner;
      const params = session ? args(session.key) : [scope.workspaceId, scope.learnerId];
      const match = session
        ? `COALESCE((SELECT MAX(revision) FROM ${tables.tracking} WHERE ${where}),0)=?`
        : '1=1';
      const expected = session ? [...params, session.expected] : [];
      const sources = [checkpoints, positions, tables.tracking];
      // ההשוואה, סימון החסימה ומחיקת המקור וכל הנגזרות הם עסקה אחת.
      // קודם מסירים את הנקודות כדי שהטריגרים לא יצטרכו לעדכן אותן.
      const [added] = await write(lock, [
        {
          sql: `INSERT INTO ${erased.tracking} (digest) SELECT ? WHERE ${match}
            ON CONFLICT DO NOTHING RETURNING digest`,
          params: [digest, ...expected]
        },
        ...sources.map((table) => ({
          sql: `DELETE FROM ${table} WHERE ${where} AND ${match} AND ${blocked(erased.tracking)}`,
          params: [...params, ...expected, digest]
        })),
        requireCondition(
          `CASE WHEN ${blocked(erased.tracking)} THEN ${sources
            .map((table) => `NOT EXISTS (SELECT 1 FROM ${table} WHERE ${where})`)
            .join(' AND ')} ELSE NOT (${match}) END`,
          [digest, ...sources.flatMap(() => params), ...expected]
        )
      ]);
      return ok(!session || added.length === 1);
    });
  }

  return {
    eraseLearner: ({ ...scope }: Scope) => erase(scope),
    eraseSession: ({ ...key }: Key, expected: number) => erase(key, { key, expected })
  };
}

// קוראים את הגרסאות בקבוצות מוגבלות לפי המפתח הראשי, כולל הספרייה ותלמידים אחרים.
// שורה בלתי קריאה עשויה להחזיק הפניה משותפת ולכן עוצרים לפני הסרת קובץ כלשהו.
async function exclusiveMedia(query: Query, scope: Scope): Promise<Result<Resource[]>> {
  const plan = mediaPlan();
  let cursor: (string | number)[] = [];
  for (;;) {
    const rows = await query(
      `SELECT learner_id,stream_id,revision,payload FROM ${tables.content} WHERE workspace_id=?
       ${cursor.length ? 'AND (learner_id,stream_id,revision)>(?,?,?)' : ''}
       ORDER BY learner_id,stream_id,revision LIMIT 32`,
      [scope.workspaceId, ...cursor]
    );
    for (const row of rows) {
      if (
        (row.learner_id !== '' && !id.allows(row.learner_id)) ||
        !id.allows(row.stream_id) ||
        !Number.isSafeInteger(row.revision) ||
        typeof row.payload !== 'string'
      )
        return fail('corrupt');
      const added = plan.include(row.learner_id === scope.learnerId, JSON.parse(row.payload));
      if (!added.ok) return added;
      cursor = [row.learner_id, row.stream_id, Number(row.revision)];
    }
    if (rows.length < 32) return ok(plan.exclusive());
  }
}

const owner = 'workspace_digest=? AND learner_digest=?';
const held = `EXISTS (SELECT 1 FROM ${erasing} WHERE ${owner})`;

export function contentErasure(query: Query, write: Write, dialect: 'postgres' | 'sqlite') {
  // עד 400 הפניות בפרסום. פרמטר יחיד שומר גם על מגבלת הקשירות של D1.
  const values =
    dialect === 'postgres'
      ? 'json_array_elements_text(CAST(? AS text)::json) AS refs(value)'
      : 'json_each(?)';
  const forbidden = `EXISTS (SELECT 1 FROM ${erased.content} WHERE digest IN (SELECT value FROM ${values}))`;
  const busy = `EXISTS (SELECT 1 FROM ${erasing} WHERE workspace_digest=?)`;

  function eraseLearner({ ...scope }: Scope, remove: RemoveMedia) {
    return safe(async () => {
      if (!validLearner(scope)) return fail('invalid');
      const workspace = await workspaceDigest(scope);
      const learner = await learnerDigest(scope);
      const pair = [workspace, learner];
      const target = [scope.workspaceId, scope.learnerId];
      const empty = `NOT EXISTS (SELECT 1 FROM ${tables.content} WHERE ${byLearner})`;
      const complete = `${blocked(erased.content)} AND ${empty}`;
      const finished = { sql: `SELECT 1 WHERE ${complete}`, params: [learner, ...target] };
      // הדגל נשמר גם אם התהליך נעצר בזמן מחיקת קובץ. רק אותה מחיקה יכולה להמשיך.
      // חידוש אחרי סיום נדרש רק אם הוחזרו שורות ישנות לצד סימן המחיקה.
      const [claimed, done] = await write(workspace, [
        {
          sql: `INSERT INTO ${erasing} (workspace_digest,learner_digest)
            SELECT ?,? WHERE NOT (${complete})
            ON CONFLICT (workspace_digest) DO UPDATE SET learner_digest=excluded.learner_digest
            WHERE ${erasing}.learner_digest=excluded.learner_digest RETURNING learner_digest`,
          params: [...pair, learner, ...target]
        },
        finished
      ]);
      if (done.length) return ok(true);
      if (!claimed.length) return fail('conflict');

      const refs = await exclusiveMedia(query, scope);
      if (!refs.ok) return refs;
      // ניסיון מקביל עבור אותו תלמיד עשוי לסיים ולשחרר את הדגל בזמן הסריקה.
      // מאשרים כל קבוצת חסימות רק כשהדגל עוד שייך לנו, לפני קריאה להסרה בפועל.
      for (let i = 0; i < refs.value.length; i += 400) {
        const part = refs.value.slice(i, i + 400);
        const digests = JSON.stringify(
          await Promise.all(part.map((ref) => mediaDigest(scope, ref)))
        );
        const [, confirmed, complete] = await write(workspace, [
          {
            sql: `INSERT INTO ${erased.content} (digest)
              SELECT value FROM ${values} WHERE ${held} ON CONFLICT DO NOTHING`,
            params: [digests, ...pair]
          },
          {
            sql: `SELECT 1 WHERE ${held} AND NOT EXISTS (
              SELECT 1 FROM ${values} WHERE NOT EXISTS (
                SELECT 1 FROM ${erased.content} WHERE digest=value))`,
            params: [...pair, digests]
          },
          finished
        ]);
        if (complete.length) return ok(true);
        if (!confirmed.length) return fail('storage');
        const removed = await removeFiles(part, remove);
        if (!removed.ok) return removed;
      }
      await write(workspace, [
        {
          sql: `INSERT INTO ${erased.content} (digest) SELECT ? WHERE ${held}
            ON CONFLICT DO NOTHING`,
          params: [learner, ...pair]
        },
        {
          sql: `DELETE FROM ${tables.content} WHERE ${byLearner} AND ${held} AND ${blocked(erased.content)}`,
          params: [...target, ...pair, learner]
        },
        {
          sql: `DELETE FROM ${erasing} WHERE ${owner} AND ${blocked(erased.content)} AND ${empty}`,
          params: [...pair, learner, ...target]
        },
        requireCondition(`${blocked(erased.content)} AND ${empty} AND NOT ${held}`, [
          learner,
          ...target,
          ...pair
        ])
      ]);
      return ok(true);
    });
  }

  return { eraseLearner, forbidden, busy };
}

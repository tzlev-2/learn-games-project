import {
  fail,
  id,
  ok,
  readPrivacy,
  retentionDays,
  type Document,
  type IdentityStore,
  type Privacy,
  type Result,
  type Scope
} from 'learning-platform/identity';

type Row = Record<string, unknown>;
export type Param = string | number | null;
export type Execute = (sql: string, args: Param[], learnerLock?: string) => Promise<Row[]>;

const privacy = 'lg_identity_privacy_v1';
const identities = 'lg_identity_v1';
const valid = (scope: Scope) => id.allows(scope?.workspaceId) && id.allows(scope?.learnerId);

async function scopeHash({ workspaceId, learnerId }: Scope) {
  const key = JSON.stringify(['lg:identity:erasure:v1', workspaceId, learnerId]);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function decode(row: Row): Result<Privacy> {
  const {
    scope_hash: scopeHash,
    workspace_id: workspaceId,
    learner_id: learnerId,
    schema_version: schemaVersion,
    state,
    days
  } = row;
  // postgres.js מחזיר BIGINT כמחרוזת.
  return readPrivacy({
    scopeHash,
    workspaceId,
    learnerId,
    schemaVersion,
    state,
    days: typeof days === 'string' && /^[1-9]\d*$/.test(days) ? Number(days) : days
  });
}

export function identityScope(doc: Document): Scope | null {
  if (doc.entity === 'learner') return { workspaceId: doc.workspaceId, learnerId: doc.id };
  if (doc.entity === 'pairing') return doc.approval;
  return 'learnerId' in doc ? doc : null;
}

// התנאי נבדק בפקודת הכתיבה עצמה גם כשאישור או הזמנה נקראו לפני תחילת המחיקה.
export async function writeGuard(doc: Document) {
  const scope = identityScope(doc);
  if (!scope) return { sql: '1=1', args: [], lock: undefined };
  const { workspaceId, learnerId } = scope;
  const denied = doc.entity === 'audit' && !doc.allowed;
  const args: Param[] = [await scopeHash(scope), learnerId];
  let sql = `NOT EXISTS (SELECT 1 FROM ${privacy}
    WHERE (scope_hash=? OR learner_id=?) AND (state<>'retention' OR schema_version<>1))`;
  if (doc.entity !== 'learner') {
    // סירוב גישה יכול להגיע דרך סביבה אחרת. לאחר הסיום אין יעד שרשאי להירשם מחדש.
    sql += ` AND EXISTS (SELECT 1 FROM ${identities} WHERE entity='learner' AND id=?${denied ? '' : ' AND workspace_id=?'})`;
    args.push(learnerId);
    if (!denied) args.push(workspaceId);
  }
  return { sql, args, lock: learnerId };
}

// בדיקה מרוכזת לפי הגיבוב גם אם שורות ישנות הוחזרו לעותק מסד ששמר את חסימות המחיקה.
export async function visibleRows(run: Execute, entity: string, rows: Row[]) {
  if (entity === 'audit') rows = rows.filter((row) => typeof row.owner_workspace === 'string');
  const scopes = new Map<Row, string>();
  for (const row of rows) {
    const learnerId = entity === 'learner' ? row.id : row.learner_id;
    const workspaceId = entity === 'audit' ? row.owner_workspace : row.workspace_id;
    if (typeof learnerId === 'string' && typeof workspaceId === 'string') {
      scopes.set(row, await scopeHash({ workspaceId, learnerId }));
    }
  }
  if (!scopes.size) return rows;
  const blocked = new Set<unknown>();
  const keys = [...new Set(scopes.values())];
  for (let i = 0; i < keys.length; i += 90) {
    const batch = keys.slice(i, i + 90);
    for (const row of await run(
      `SELECT scope_hash FROM ${privacy} WHERE scope_hash IN (${batch.map(() => '?').join(',')})
       AND (state<>'retention' OR schema_version<>1)`,
      batch
    ))
      blocked.add(row.scope_hash);
  }
  return rows.filter((row) => !blocked.has(scopes.get(row)));
}

type Lifecycle = Pick<
  IdentityStore,
  'beginErasure' | 'finishErasure' | 'pendingErasures' | 'retention' | 'setRetention'
>;

export function lifecycle(
  run: Execute,
  get: IdentityStore['get'],
  auditSubject: string
): Lifecycle {
  async function policy(scope: Scope, hash: string): Promise<Result<Privacy | null>> {
    const [row, duplicate] = await run(
      `SELECT * FROM ${privacy} WHERE scope_hash=? OR (workspace_id=? AND learner_id=?)`,
      [hash, scope.workspaceId, scope.learnerId]
    );
    if (!row) return ok(null);
    if (duplicate || row.scope_hash !== hash) return fail('corrupt');
    const result = decode(row);
    if (!result.ok) return result;
    const value = result.value;
    if (
      value.state !== 'done' &&
      (value.workspaceId !== scope.workspaceId || value.learnerId !== scope.learnerId)
    )
      return fail('corrupt');
    return result;
  }

  async function active(scope: Scope) {
    const learner = await get('learner', scope.learnerId);
    if (!learner.ok) return learner;
    return learner.value?.value.workspaceId === scope.workspaceId ? ok(true) : fail('not_found');
  }

  async function save(
    scope: Scope,
    hash: string,
    state: 'pending' | 'retention',
    days: number | null
  ) {
    const { workspaceId, learnerId } = scope;
    const saved = await run(
      `INSERT INTO ${privacy} (scope_hash,schema_version,workspace_id,learner_id,state,days)
       SELECT ?,1,workspace_id,id,?,? FROM ${identities}
       WHERE entity='learner' AND workspace_id=? AND id=?
       ON CONFLICT (scope_hash) DO UPDATE SET state=excluded.state, days=excluded.days
       WHERE ${privacy}.state='retention' AND ${privacy}.schema_version=1
       AND ${privacy}.workspace_id=excluded.workspace_id AND ${privacy}.learner_id=excluded.learner_id
       RETURNING scope_hash`,
      [hash, state, days, workspaceId, learnerId],
      learnerId
    );
    return saved.length === 1;
  }

  return {
    async beginErasure(input) {
      const scope = { ...input };
      if (!valid(scope)) return fail('invalid');
      try {
        const hash = await scopeHash(scope);
        const before = await policy(scope, hash);
        if (!before.ok) return before;
        if (before.value && before.value.state !== 'retention') return ok(before.value.state);
        const learner = await active(scope);
        if (!learner.ok && learner.reason !== 'not_found') return learner;
        if (learner.ok && (await save(scope, hash, 'pending', null))) return ok('started');
        const result = await policy(scope, hash);
        if (!result.ok) return result;
        const state = result.value?.state;
        return state === 'done' || state === 'pending' ? ok(state) : fail('not_found');
      } catch {
        return fail('storage');
      }
    },
    async pendingErasures(workspaceId) {
      if (!id.allows(workspaceId)) return fail('invalid');
      try {
        const pending: string[] = [];
        for (const row of await run(
          `SELECT * FROM ${privacy} WHERE workspace_id=? AND state='pending' ORDER BY learner_id`,
          [workspaceId]
        )) {
          const result = decode(row);
          if (!result.ok) return result;
          const doc = result.value;
          if (doc.state !== 'pending' || doc.scopeHash !== (await scopeHash(doc)))
            return fail('corrupt');
          pending.push(doc.learnerId);
        }
        return ok(pending);
      } catch {
        return fail('storage');
      }
    },
    async finishErasure(input) {
      const scope = { ...input };
      if (!valid(scope)) return fail('invalid');
      try {
        const hash = await scopeHash(scope);
        const result = await policy(scope, hash);
        if (!result.ok) return result;
        if (!result.value || result.value.state === 'retention') return fail('not_found');
        const { workspaceId, learnerId } = scope;
        // מזהה תלמיד יחיד בכל המאגר. גם מזהה מכשיר יכול להופיע בסירוב בנתיב של תלמיד אחר.
        const related = `(entity='learner' AND id=?) OR learner_id=? OR
          (entity='audit' AND ${auditSubject} IN (
            SELECT id FROM ${identities} WHERE entity='pairing' AND learner_id=?))`;
        const args = [learnerId, learnerId, learnerId];
        // חזרה אחרי שחזור חלקי מנקה גם שורות שהוחזרו מגיבוי ישן לצד סימן הסיום.
        await run(
          `DELETE FROM ${identities} WHERE (${related}) AND EXISTS (
            SELECT 1 FROM ${privacy} WHERE scope_hash=? AND schema_version=1 AND
            (state='done' OR (state='pending' AND learner_id=? AND workspace_id=?)))
           AND NOT EXISTS (
            SELECT 1 FROM ${identities} WHERE entity='learner' AND id=? AND workspace_id<>?)`,
          [...args, hash, learnerId, workspaceId, learnerId, workspaceId],
          learnerId
        );
        // אם הכתיבה השנייה נכשלת, החסימה והמזהים לחידוש המחיקה נשמרים.
        const finished = await run(
          `UPDATE ${privacy} SET state='done',workspace_id=NULL,learner_id=NULL
           WHERE scope_hash=? AND state IN ('pending','done') AND schema_version=1
           AND NOT EXISTS (SELECT 1 FROM ${identities} WHERE ${related}) RETURNING scope_hash`,
          [hash, ...args],
          learnerId
        );
        return finished.length === 1 ? ok(true) : fail('storage');
      } catch {
        return fail('storage');
      }
    },
    async retention(input) {
      const scope = { ...input };
      if (!valid(scope)) return fail('invalid');
      try {
        const result = await policy(scope, await scopeHash(scope));
        if (!result.ok) return result;
        if (result.value && result.value.state !== 'retention') return fail('not_found');
        const learner = await active(scope);
        return learner.ok ? ok(result.value?.days ?? null) : learner;
      } catch {
        return fail('storage');
      }
    },
    async setRetention(input, days) {
      const scope = { ...input };
      if (!valid(scope) || !retentionDays.allows(days)) return fail('invalid');
      try {
        const hash = await scopeHash(scope);
        const result = await policy(scope, hash);
        if (!result.ok) return result;
        const learner = await active(scope);
        if (!learner.ok) return learner;
        return (await save(scope, hash, 'retention', days)) ? ok(true) : fail('not_found');
      } catch {
        return fail('storage');
      }
    }
  };
}

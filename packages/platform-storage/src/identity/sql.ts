import {
  fail,
  ok,
  readIdentity,
  type Result,
  type Document,
  type Entity,
  type IdentityStore,
  type Stored
} from 'learning-platform/identity';

type Row = Record<string, unknown>;
type Param = string | number | null;
type Execute = (sql: string, args: Param[]) => Promise<Row[]>;

const table = 'lg_identity_v1';
const fields = [
  'workspace_id',
  'learner_id',
  'subject',
  'token_hash',
  'code_hash',
  'claim_hash',
  'pending_until'
];
function indexes(doc: Document): Param[] {
  const pair = doc.entity === 'pairing' ? doc : null;
  const grant = doc.entity === 'invitation' ? doc : null;
  return [
    'workspaceId' in doc ? doc.workspaceId : (pair?.approval?.workspaceId ?? null),
    'learnerId' in doc ? doc.learnerId : (pair?.approval?.learnerId ?? null),
    doc.entity === 'workspace' ? doc.created.subject : (grant?.accepted?.subject ?? null),
    grant?.tokenHash ?? pair?.activation?.tokenHash ?? null,
    pair && !pair.approval ? pair.codeHash : null,
    pair && !pair.activation && !pair.revoked ? pair.claimHash : null,
    pair && !pair.approval ? pair.claimExpiresAt : null
  ];
}

function decode<K extends Entity>(entity: K, row: Row): Result<Stored<K>> {
  if (
    typeof row.payload !== 'string' ||
    typeof row.revision !== 'number' ||
    !Number.isSafeInteger(row.revision) ||
    row.revision < 1
  )
    return fail('corrupt');
  let raw: unknown;
  try {
    raw = JSON.parse(row.payload);
  } catch {
    return fail('corrupt');
  }
  const doc = readIdentity(entity, raw);
  if (!doc.ok) return doc;
  // מפתחות החיפוש הם הקרנה בלבד, ואינם יכולים להחליף את ההרשאות שבמסמך.
  if (
    doc.value.id !== row.id ||
    indexes(doc.value).some((value, i) => {
      const actual = row[fields[i]];
      return fields[i] === 'pending_until' && typeof value === 'number'
        ? String(actual) !== String(value)
        : actual !== value;
    })
  )
    return fail('corrupt');
  return ok({ revision: row.revision, value: doc.value });
}

/** משותף רק לספקי זהות שתומכים בכתיבה מותנית ובקריאות עדכניות. */
export function identitySql(run: Execute): IdentityStore {
  async function rows<K extends Entity>(entity: K, where: string, args: Param[]) {
    return run(`SELECT * FROM ${table} WHERE entity=? AND ${where}`, [entity, ...args]);
  }
  async function one<K extends Entity>(
    entity: K,
    where: string,
    key: string
  ): Promise<Result<Stored<K> | null>> {
    try {
      const result = await rows(entity, where, [key]);
      if (result.length > 1) return fail('corrupt');
      return result.length ? decode(entity, result[0]) : ok(null);
    } catch {
      return fail('storage');
    }
  }
  async function many<K extends Entity>(
    entity: K,
    where: string,
    ...args: string[]
  ): Promise<Result<Document<K>[]>> {
    try {
      const documents: Document<K>[] = [];
      for (const row of await rows(entity, where + ' ORDER BY id', args)) {
        const decoded = decode(entity, row);
        if (!decoded.ok) return decoded;
        documents.push(decoded.value.value);
      }
      return ok(documents);
    } catch {
      return fail('storage');
    }
  }
  const scope = 'workspace_id=? AND learner_id=?';
  return {
    get: (entity, id) => one(entity, 'id=?', id),
    owned: (subject) => many('workspace', 'subject=?', subject),
    async learners(workspace, ids) {
      if (ids === undefined) return many('learner', 'workspace_id=?', workspace);
      const visible: Document<'learner'>[] = [];
      for (let i = 0; i < ids.length; i += 50) {
        const batch = ids.slice(i, i + 50);
        const rows = await many(
          'learner',
          `workspace_id=? AND id IN (${batch.map(() => '?').join(',')})`,
          workspace,
          ...batch
        );
        if (!rows.ok) return rows;
        visible.push(...rows.value);
      }
      return ok(visible);
    },
    memberships: (subject, workspace, learner) => {
      if (workspace === undefined) return many('invitation', 'subject=?', subject);
      return learner === undefined
        ? many('invitation', 'subject=? AND workspace_id=?', subject, workspace)
        : many('invitation', 'subject=? AND ' + scope, subject, workspace, learner);
    },
    invitations: (s) => many('invitation', scope, s.workspaceId, s.learnerId),
    devices: (s) => many('pairing', scope, s.workspaceId, s.learnerId),
    invitation: (hash) => one('invitation', 'token_hash=?', hash),
    pairing: (by, hash) =>
      one(
        'pairing',
        { code: 'code_hash=?', claim: 'claim_hash=?', device: 'token_hash=?' }[by],
        hash
      ),
    async write(document, expected) {
      const checked = readIdentity(document.entity, document);
      if (!checked.ok) return checked;
      const { entity, id } = document;
      const values = [...indexes(document), JSON.stringify(document)];
      try {
        if (expected === 0) {
          const saved = await run(
            `INSERT INTO ${table} (entity,id,revision,${fields.join(',')},payload)
             VALUES (?,?,1,${values.map(() => '?').join(',')}) ON CONFLICT DO NOTHING RETURNING id`,
            [entity, id, ...values]
          );
          return ok(saved.length === 1);
        }
        if (entity !== 'invitation' && entity !== 'pairing' && entity !== 'attempts')
          return fail('invalid');
        const [previous] = await rows(entity, 'id=?', [id]);
        if (!previous) return ok(false);
        const current = decode(entity, previous);
        if (!current.ok) return current;
        if (current.value.revision !== expected) return ok(false);
        const saved = await run(
          `UPDATE ${table} SET revision=revision+1,${fields.map((f) => f + '=?').join(',')},payload=?
           WHERE entity=? AND id=? AND revision=? AND payload=? RETURNING id`,
          [...values, entity, id, expected, String(previous.payload)]
        );
        return ok(saved.length === 1);
      } catch {
        return fail('storage');
      }
    },
    async expirePending(now) {
      try {
        // מנקים רק בקשות שלא אושרו. קוד שהוקצה מחדש אינו מחזיר לחיים בקשה קודמת.
        for (const row of await rows('pairing', 'pending_until<=? ORDER BY pending_until LIMIT 4', [
          now
        ])) {
          const current = decode('pairing', row);
          if (!current.ok) return current;
          if (!current.value.value.approval && current.value.value.claimExpiresAt <= now)
            await run(
              `DELETE FROM ${table} WHERE entity='pairing' AND id=? AND revision=? AND payload=?`,
              [current.value.value.id, current.value.revision, String(row.payload)]
            );
        }
        return ok(true);
      } catch {
        return fail('storage');
      }
    }
  };
}

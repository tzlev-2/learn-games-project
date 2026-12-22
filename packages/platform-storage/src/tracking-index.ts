import {
  fail,
  ok,
  pointer,
  questionKey,
  readCheckpoint,
  readPointer,
  readStoredBatch,
  sameStream,
  type Batch,
  type Checkpoint,
  type Key,
  type Observation,
  type Pointer,
  type RecordVersion,
  type Result,
  type Snapshot
} from 'learning-platform';
import { args, byKey, safe, type Query, type Command, type Write } from './queries';
import { learnerDigest, trackingDigests } from './erasure';
import { trackingBlocked } from './sql-erasure';
import { checkpoints, positions, tables } from './migration';

function chunks<T>(values: readonly T[], size: number) {
  const groups: T[][] = [];
  for (let i = 0; i < values.length; i += size) groups.push(values.slice(i, i + size));
  return groups;
}
const binds = (n: number) => Array(n).fill('?').join(',');
const columns = 'schema_version,revision,sequence,event_id,question_id';
function decode(row: Record<string, unknown>) {
  return readPointer({
    schemaVersion: row.schema_version,
    revision: row.revision,
    sequence: row.sequence,
    eventId: row.event_id,
    question: row.question_id
  });
}
function params(key: Key, p: Pointer) {
  return [...args(key), p.schemaVersion, p.revision, p.sequence, p.eventId, p.question];
}
function insert(table: string, columns: string, params: Command['params']): Command {
  const sql = `INSERT INTO ${table} (workspace_id,learner_id,stream_id,${columns}) SELECT ${binds(params.length)}`;
  return {
    sql: sql + ' RETURNING revision',
    guarded: sql + ' WHERE changes()=1 RETURNING revision',
    params
  };
}

export function trackingIndex(query: Query, write: Write) {
  // כל חיפוש משתמש במפתח ייחודי או באינדקס מסודר של השאלה. המספרים מחולקים לפי מגבלת D1.
  async function lookup(
    key: Key,
    state: Checkpoint,
    probes: readonly Observation[]
  ): Promise<Result<Snapshot>> {
    const found = new Map<number, Pointer>();
    const sets = [
      ['event_id', probes.map((e) => e.id)],
      ['sequence', probes.filter((e) => e.sequence <= state.position).map((e) => e.sequence)],
      ['question_id', probes.map(questionKey).filter(Boolean)]
    ] as const;
    for (const [field, values] of sets) {
      for (const group of chunks([...new Set<string | number>(values)], 90)) {
        const last = field === 'question_id';
        const rows = await query(
          last
            ? `WITH requested(q) AS (VALUES ${group.map(() => '(?)').join(',')})
               SELECT ${columns} FROM ${positions} WHERE ${byKey} AND sequence IN (
                 SELECT (SELECT MAX(sequence) FROM ${positions}
                   WHERE ${byKey} AND question_id=requested.q AND sequence<=?) FROM requested)`
            : `SELECT ${columns} FROM ${positions} WHERE ${byKey} AND ${field} IN (${binds(group.length)})`,
          last ? [...group, ...args(key), ...args(key), state.position] : [...args(key), ...group]
        );
        for (const row of rows) {
          const value = decode(row);
          if (!value.ok) return value;
          // כותב אחר עשוי להתקדם בין הקריאות. סינון בטווח כאן שומר את חיפוש המזהה נקודתי גם ב־SQLite.
          if (value.value.revision <= state.revision) {
            if (value.value.sequence > state.position) return fail('corrupt');
            found.set(value.value.sequence, value.value);
          }
        }
      }
    }

    // לא שומרים עותק נוסף של האירוע. כל אצוות מקור מבוקשת נקראת פעם אחת.
    const matches: Observation[] = [];
    const revisions = new Set([...found.values()].map((p) => p.revision));
    for (const group of chunks([...revisions], 90)) {
      const rows = await query(
        `SELECT revision,payload FROM ${tables.tracking} WHERE ${byKey} AND revision IN (${binds(group.length)})`,
        [...args(key), ...group]
      );
      for (const row of rows) {
        const doc = readStoredBatch(JSON.parse(String(row.payload)));
        if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
        if (!sameStream(state.info, doc.value.value)) return fail('corrupt');
        for (const event of doc.value.value.events) {
          const ref = found.get(event.sequence);
          if (!ref || ref.revision !== row.revision) continue;
          if (event.id !== ref.eventId || questionKey(event) !== ref.question)
            return fail('corrupt');
          matches.push(event);
          found.delete(event.sequence);
        }
      }
    }
    if (found.size !== 0) return fail('corrupt');
    return ok({ checkpoint: state, matches });
  }

  function resume(key: Key, probes: readonly Observation[]) {
    return safe<Snapshot | null>(async () => {
      const [head] = await query(
        `SELECT h.rev,c.revision,c.payload,c.dirty,h.last_position,
                CASE WHEN ${trackingBlocked} THEN 1 ELSE 0 END AS blocked FROM
           (SELECT (SELECT MAX(revision) FROM ${tables.tracking} WHERE ${byKey}) AS rev,
                   (SELECT MAX(sequence) FROM ${positions} WHERE ${byKey}) AS last_position) h
         LEFT JOIN (SELECT revision,payload,dirty FROM ${checkpoints} WHERE ${byKey} ORDER BY revision DESC LIMIT 1) c ON 1=1`,
        [...(await trackingDigests(key)), ...args(key), ...args(key), ...args(key)]
      );
      // בודקים גם כשהיסטוריה ישנה הוחזרה לצד סימן המחיקה.
      if (head.blocked === 1) return fail('forbidden');
      if (head.revision === null) {
        if (head.rev !== null) return ok(null);
        return head.last_position === null
          ? ok({ checkpoint: null, matches: [] })
          : fail('corrupt');
      }
      const state = readCheckpoint(key, JSON.parse(String(head.payload)));
      if (!state.ok) return state;
      if (head.dirty !== 0 && head.dirty !== 1) return fail('corrupt');
      if (head.revision !== state.value.revision || Number(head.rev) < state.value.revision)
        return fail('corrupt');
      if (
        head.dirty !== 0 ||
        head.rev !== head.revision ||
        head.last_position !== state.value.position
      )
        return ok(null);
      return lookup(key, state.value, probes);
    });
  }

  function plan(
    key: Key,
    expected: number,
    batch: Batch,
    checkpoint: Checkpoint
  ): Result<Command[]> {
    const state = readCheckpoint(key, checkpoint);
    if (!state.ok) return state;
    if (
      checkpoint.revision !== expected + 1 ||
      !sameStream(checkpoint.info, batch) ||
      checkpoint.position !== batch.events.at(-1)?.sequence
    )
      return fail('invalid');
    const commands = batch.events.map((e) =>
      insert(positions, columns, params(key, pointer(e, checkpoint.revision)))
    );
    commands.push(
      insert(checkpoints, 'revision,payload', [
        ...args(key),
        checkpoint.revision,
        JSON.stringify(checkpoint)
      ])
    );
    return ok(commands);
  }

  // השלמה ניתנת לחידוש. השורות מצביעות רק על יומן שכבר קיים. הנקודה מתפרסמת בסוף בלבד.
  function rebuild({ ...key }: Key, rows: RecordVersion[], checkpoint: Checkpoint) {
    return safe<boolean>(async () => {
      const state = readCheckpoint(key, checkpoint);
      if (!state.ok) return state;
      if (state.value.revision !== rows.length) return fail('corrupt');
      if ((await query(`SELECT 1 WHERE ${trackingBlocked}`, await trackingDigests(key))).length)
        return ok(false);
      // אם המקור נערך מבחוץ, נקודה קיימת מאותה גרסה חייבת להתאים גם לחישוב החוזר.
      const [current] = await query(
        `SELECT payload FROM ${checkpoints} WHERE ${byKey} AND revision=?`,
        [...args(key), checkpoint.revision]
      );
      if (current) {
        const previous = readCheckpoint(key, JSON.parse(String(current.payload)));
        if (!previous.ok) return previous;
        const old = previous.value;
        if (
          old.kind !== checkpoint.kind ||
          !sameStream(old.info, checkpoint.info) ||
          old.revision !== checkpoint.revision ||
          old.position !== checkpoint.position ||
          (old.assessment &&
            Object.entries(old.assessment).some(
              ([field, value]) =>
                value !== checkpoint.assessment?.[field as keyof typeof old.assessment]
            ))
        )
          return fail('corrupt');
      }
      const expected: Pointer[] = [];
      for (const row of rows) {
        const doc = readStoredBatch(row.payload);
        if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
        for (const event of doc.value.value.events) expected.push(pointer(event, row.revision));
      }
      if (expected.length !== checkpoint.position) return fail('corrupt');
      const existing = await query(
        `SELECT ${columns} FROM ${positions} WHERE ${byKey} AND revision<=? ORDER BY sequence`,
        [...args(key), rows.length]
      );
      const seen = new Set<number>();
      for (const row of existing) {
        const value = decode(row);
        if (!value.ok) return value;
        const p = value.value;
        const ref = expected[p.sequence - 1];
        if (
          !ref ||
          p.eventId !== ref.eventId ||
          p.question !== ref.question ||
          p.revision !== ref.revision
        )
          return fail('corrupt');
        seen.add(p.sequence);
      }
      const missing = expected.filter((p) => !seen.has(p.sequence));
      // מחיקה יכולה להסתיים אחרי קריאת ההיסטוריה ובין אצוות. כל כתיבה בודקת
      // שוב שהמקור עדיין קיים באותה גרסה, בתוך העסקה של אותו תלמיד.
      const lock = await learnerDigest(key);
      const head = `(SELECT MAX(revision) FROM ${tables.tracking} WHERE ${byKey})`;
      const latest = [...args(key), rows.length];
      for (const part of chunks(missing, 1200)) {
        await write(
          lock,
          chunks(part, 12).map((group) => ({
            sql: `WITH missing(${columns}) AS (VALUES ${group.map(() => '(?,?,?,?,?)').join(',')})
              INSERT INTO ${positions} (workspace_id,learner_id,stream_id,${columns})
              SELECT ?,?,?,CAST(schema_version AS INTEGER),CAST(revision AS INTEGER),
                CAST(sequence AS INTEGER),event_id,question_id FROM missing
              WHERE ${head}=? ON CONFLICT DO NOTHING`,
            params: [...group.flatMap((p) => params(key, p).slice(3)), ...args(key), ...latest]
          }))
        );
      }
      const [count] = await query(
        `SELECT ${head} AS revision, COUNT(*) AS n FROM ${positions} WHERE ${byKey} AND revision<=?`,
        [...args(key), ...latest]
      );
      if (count.revision !== rows.length) return ok(false);
      if (Number(count.n) !== expected.length) return fail('corrupt');
      await write(lock, [
        {
          sql: `INSERT INTO ${checkpoints} (workspace_id,learner_id,stream_id,revision,payload)
            SELECT ?,?,?,?,? WHERE ${head}=? ON CONFLICT DO NOTHING`,
          params: [...latest, JSON.stringify(checkpoint), ...latest]
        },
        {
          sql: `UPDATE ${checkpoints} SET dirty=0 WHERE ${byKey} AND revision=? AND dirty=1`,
          params: latest
        }
      ]);
      const snapshot = await resume(key, []);
      if (!snapshot.ok) return snapshot;
      return ok(snapshot.value?.checkpoint?.revision === rows.length);
    });
  }

  return { plan, resume, rebuild };
}

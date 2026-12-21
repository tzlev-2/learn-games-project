import { Database } from 'bun:sqlite';
import type { LearningEvent } from 'learning-core';
import { advanceAssessment, type AssessmentCursor, type Curriculum } from 'learning-engine';
import { readAssessmentEvent, toV1 } from './assessment/document';
import { assessmentEventV1, legacyAssessment, scopeSchema, type Scope } from './assessment/schemas';
import {
  assessmentMigrations,
  assessmentVersion,
  migrateAssessment
} from './assessment/sqlite-migrations';

type Failure = { ok: false; reason: 'invalid' | 'future' | 'conflict' | 'storage' };
type Result = { ok: true; events: LearningEvent[] } | Failure;
type Row = { position: number; event_id: string; payload: string };
const invalid = { ok: false, reason: 'invalid' } as const;
const storage = { ok: false, reason: 'storage' } as const;

// נתוני אירוע הם רשומת ערכים פשוטים. סדר השדות ב־JSON אינו חלק מהזהות.
function sameEvent(a: LearningEvent, b: LearningEvent) {
  return (
    a.id === b.id &&
    a.at === b.at &&
    a.type === b.type &&
    a.session === b.session &&
    Object.keys(a.data).length === Object.keys(b.data).length &&
    Object.entries(a.data).every(([key, value]) => b.data[key] === value)
  );
}

/** פותח את יומן ההערכה המקומי. הארגון והתלמיד מגיעים משכבת ההרשאות בלבד. */
export function repository(db: Database, curriculum: Curriculum): ReturnType<typeof open> {
  try {
    const reason = migrateAssessment(db);
    if (!reason) return open(db, curriculum);
    const failure = (): Failure => ({ ok: false, reason });
    return { load: failure, append: failure };
  } catch {
    return { load: () => storage, append: () => storage };
  }
}

function open(db: Database, curriculum: Curriculum) {
  const select = db.query<Row, [string, string, string]>(
    `SELECT position, event_id, payload FROM assessment_events_v1
     WHERE organization=? AND learner=? AND session=? ORDER BY position`
  );
  const insert = db.prepare(`INSERT INTO assessment_events_v1
    (organization,learner,session,position,event_id,payload) VALUES (?,?,?,?,?,?)`);

  function read(scope: Scope):
    | Failure
    | {
        ok: true;
        events: LearningEvent[];
        cursor: AssessmentCursor | undefined;
      } {
    if (!scopeSchema.allows(scope)) return invalid;
    const version = assessmentVersion(db);
    if (version !== assessmentMigrations.length)
      return { ok: false, reason: version === 'future' ? 'future' : 'invalid' };
    const events: LearningEvent[] = [];
    const ids = new Set<string>();
    for (const row of select.all(scope.organization, scope.learner, scope.session)) {
      if (row.position !== events.length || typeof row.payload !== 'string') return invalid;
      let raw: unknown;
      try {
        raw = JSON.parse(row.payload);
      } catch {
        return invalid;
      }
      const result = readAssessmentEvent(raw, scope, row.position);
      if (!result.ok) return result;
      const { event } = result.value;
      if (row.event_id !== event.id || ids.has(event.id)) return invalid;
      ids.add(event.id);
      events.push(event);
    }
    const cursor = advanceAssessment(undefined, events, curriculum);
    if (events.length && !cursor) return invalid;
    return { ok: true, events, cursor };
  }

  const write = db.transaction((scope: Scope, revision: number, input: unknown): Result => {
    const current = read(scope);
    if (!current.ok) return current;
    if (
      !Number.isSafeInteger(revision) ||
      revision < 0 ||
      !legacyAssessment.allows(input) ||
      input.session !== scope.session
    )
      return invalid;
    const { events, cursor } = current;
    const old = events[revision];
    if (old && sameEvent(old, input)) return { ok: true, events };
    if (events.length !== revision || events.some((e) => e.id === input.id))
      return { ok: false, reason: 'conflict' };
    const document = toV1(input, scope, revision);
    if (!assessmentEventV1.allows(document) || !advanceAssessment(cursor, [input], curriculum))
      return invalid;
    const result = insert.run(
      scope.organization,
      scope.learner,
      scope.session,
      revision,
      input.id,
      JSON.stringify(document)
    );
    if (result.changes !== 1) return storage;
    return { ok: true, events: [...events, input] };
  });
  return {
    load(scope: Scope): Result {
      try {
        const result = read(scope);
        return result.ok ? { ok: true, events: result.events } : result;
      } catch {
        return storage;
      }
    },
    append(scope: Scope, revision: number, input: unknown): Result {
      try {
        return write.immediate(scope, revision, input);
      } catch {
        return storage;
      }
    }
  };
}

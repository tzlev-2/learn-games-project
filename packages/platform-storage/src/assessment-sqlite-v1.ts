import { Database } from 'bun:sqlite';
import { eventSchema, type LearningEvent } from 'learning-core';
import { replay, type Curriculum } from 'learning-engine';

// זהות הארגון והתלמיד מגיעה משכבת ההרשאות של השרת בלבד.
type Scope = { organization: string; learner: string; session: string };
type Result =
  | { ok: true; events: LearningEvent[] }
  | { ok: false; reason: 'invalid' | 'conflict' | 'storage' };
export function repository(db: Database, curriculum: Curriculum) {
  db.run(`CREATE TABLE IF NOT EXISTS assessment_events_v1 (
    organization TEXT NOT NULL, learner TEXT NOT NULL, session TEXT NOT NULL,
    position INTEGER NOT NULL, event_id TEXT NOT NULL, payload TEXT NOT NULL,
    PRIMARY KEY (organization,learner,session,position),
    UNIQUE (organization,learner,session,event_id))`);
  const select = db.query<{ payload: string }, [string, string, string]>(
    'SELECT payload FROM assessment_events_v1 WHERE organization=? AND learner=? AND session=? ORDER BY position'
  );
  const insert = db.prepare('INSERT INTO assessment_events_v1 VALUES (?,?,?,?,?,?)');
  function load(scope: Scope): Result {
    try {
      const { organization, learner, session } = scope;
      if (!organization || !learner || !session) return { ok: false, reason: 'invalid' };
      const events = select
        .all(organization, learner, session)
        .map((row) => JSON.parse(row.payload));
      if (
        !events.every((e) => eventSchema.allows(e) && e.session === session) ||
        (events.length && !replay(events, curriculum))
      )
        return { ok: false, reason: 'invalid' };
      return { ok: true, events };
    } catch {
      return { ok: false, reason: 'storage' };
    }
  }
  const write = db.transaction((scope: Scope, revision: number, input: unknown): Result => {
    const current = load(scope);
    if (!current.ok) return current;
    if (!eventSchema.allows(input) || input.session !== scope.session)
      return { ok: false, reason: 'invalid' };
    const { id, session, at, type, data } = input;
    const event = { id, session, at, type, data };
    const old = current.events[revision];
    if (old && JSON.stringify(old) === JSON.stringify(event)) return current;
    if (current.events.length !== revision || current.events.some((e) => e.id === id))
      return { ok: false, reason: 'conflict' };
    const events = [...current.events, event];
    if (!replay(events, curriculum)) return { ok: false, reason: 'invalid' };
    insert.run(scope.organization, scope.learner, session, revision, id, JSON.stringify(event));
    return { ok: true, events };
  });
  return {
    load,
    append(scope: Scope, revision: number, input: unknown): Result {
      try {
        return write.immediate(scope, revision, input);
      } catch {
        return { ok: false, reason: 'storage' };
      }
    }
  };
}

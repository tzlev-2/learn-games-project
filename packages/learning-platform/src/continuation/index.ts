import { readDocument } from 'learning-core/document';
import { advanceAssessment, readAssessmentCursor, type AssessmentCursor } from 'learning-engine';
import { reading } from 'learning-engine/reading';
import { acceptsEvents, validAttempts, type Activity, type ActivityProvider } from '../activities';
import { ok, fail, type Key, type Result, type Snapshot } from '../contracts';
import type { Batch, Observation, Publication } from '../schemas/v1';
import { learningEvents, sameStream, selectFresh, type Stream, type Receipt } from '../tracking';
import { checkpointV1, pointerV1 } from './v1';
import { letterCheckpointV2 } from './letter-v2';

const checkpointSchema = checkpointV1.or(letterCheckpointV2);
export type Checkpoint = Omit<typeof checkpointSchema.infer, 'assessment'> & {
  assessment?: AssessmentCursor;
};
export type Pointer = typeof pointerV1.infer;

export function readPointer(raw: unknown): Result<Pointer> {
  const result = readDocument(raw, { version: 1, schema: pointerV1 });
  if (!result.ok) return fail(result.reason === 'future' ? 'future' : 'corrupt');
  return ok(result.value);
}

export function readCheckpoint(key: Key, raw: unknown): Result<Checkpoint> {
  if (
    raw &&
    typeof raw === 'object' &&
    'activityVersion' in raw &&
    typeof raw.activityVersion === 'number' &&
    Number.isSafeInteger(raw.activityVersion) &&
    raw.activityVersion > 2
  )
    return fail('future');
  const result = readDocument(raw, { version: 1, schema: checkpointSchema });
  if (!result.ok) return fail(result.reason === 'future' ? 'future' : 'corrupt');
  const { assessment, ...state } = result.value;
  if (
    state.workspaceId !== key.workspaceId ||
    state.learnerId !== key.learnerId ||
    state.id !== key.id ||
    state.position < state.revision ||
    state.position > state.revision * 100
  )
    return fail('corrupt');
  if (state.kind !== 'assessment')
    return 'assessment' in result.value ? fail('corrupt') : ok(state);
  if (
    assessment &&
    typeof assessment === 'object' &&
    'schemaVersion' in assessment &&
    typeof assessment.schemaVersion === 'number' &&
    assessment.schemaVersion > 1
  )
    return fail('future');
  const cursor = readAssessmentCursor(assessment, reading);
  return cursor && cursor.step < state.position
    ? ok({ ...state, assessment: cursor })
    : fail('corrupt');
}

// קידוד אחיד לשאלה ריקה, לתווי בקרה ולשאלה שאינה קיימת.
export function questionKey(event: Observation): string {
  return event.type === 'question.attempt' && typeof event.data.question === 'string'
    ? JSON.stringify(event.data.question)
    : '';
}

export function pointer(event: Observation, revision: number): Pointer {
  return {
    schemaVersion: 1,
    revision,
    sequence: event.sequence,
    eventId: event.id,
    question: questionKey(event)
  };
}

function advance(
  key: Key,
  info: Stream['info'],
  activity: Activity,
  revision: number,
  fresh: Observation[],
  prior?: Checkpoint | null
): Result<Checkpoint> {
  const kind = activity.continuation;
  if (!kind || !fresh.length) return fail('invalid');
  const state: Checkpoint = {
    schemaVersion: 1,
    workspaceId: key.workspaceId,
    learnerId: key.learnerId,
    id: key.id,
    info,
    revision,
    position: fresh.at(-1)!.sequence,
    kind,
    // נקודת עבר תקפה נשארת במקור. הגרסה מתקדמת רק עם הכתיבה הבאה או בבנייה מחדש.
    activityVersion: activity.activityVersion ?? 1
  };
  if (kind === 'assessment') {
    const cursor = advanceAssessment(prior?.assessment, fresh, reading);
    if (!cursor) return fail('invalid');
    state.assessment = cursor;
  }
  return ok(state);
}

/** בנייה מחדש רק אחרי שחזור מלא ואימות כל הרשומות. */
export function recover(key: Key, stream: Stream, revision: number) {
  return advance(key, stream.info, stream.activity, revision, stream.events);
}

type ContinuationPlan = { receipt: Receipt; write?: { batch: Batch; checkpoint: Checkpoint } };

/** השאילתה מביאה לכל שאלה את הניסיון האחרון, גם אם התקבל לפני אצוות רבות. */
export function planContinuation(
  key: Key,
  snapshot: Snapshot,
  input: Batch,
  provider: ActivityProvider,
  content?: Publication
): Result<ContinuationPlan> {
  const { checkpoint, matches } = snapshot;
  const { events, ...info } = input;
  if (checkpoint && !sameStream(checkpoint.info, info)) return fail('conflict');
  const activity = provider(info.gameId, info.skillId);
  if (!activity?.continuation) return fail('unsupported');
  if (checkpoint && checkpoint.kind !== activity.continuation) return fail('corrupt');
  if (checkpoint && checkpoint.activityVersion > (activity.activityVersion ?? 1))
    return fail('future');
  const position = checkpoint?.position ?? 0;
  const plan = selectFresh(position, matches, events);
  if (!plan.ok) return plan;
  const fresh = plan.value;
  const receipt = {
    accepted: fresh.length,
    duplicates: events.length - fresh.length,
    nextSequence: position + fresh.length + 1
  };
  const signals = learningEvents(key.id, fresh);
  if (!acceptsEvents(activity, signals, info.content, content)) return fail('invalid');
  if (activity.continuation === 'question') {
    const ordered = [...matches].sort((a, b) => a.sequence - b.sequence);
    const prior = learningEvents(key.id, ordered);
    if (!acceptsEvents(activity, prior, info.content)) return fail('corrupt');
    if (!validAttempts(signals, prior)) return fail('invalid');
  }
  if (!fresh.length) return ok({ receipt });
  const state = advance(key, info, activity, (checkpoint?.revision ?? 0) + 1, fresh, checkpoint);
  if (!state.ok) return state;
  return ok({ receipt, write: { batch: { ...info, events: fresh }, checkpoint: state.value } });
}

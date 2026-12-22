import type { LearningEvent } from 'learning-core';
import { readStoredBatch } from './documents';
import { batch, type Publication, type Batch, type Observation } from './schemas/v1';
import { ok, fail, type Result, type RecordVersion } from './contracts';
import { acceptsEvents, type ActivityProvider, type Activity } from './activities';

export type Stream = { info: Omit<Batch, 'events'>; events: Observation[]; activity: Activity };
export function learningEvents(session: string, rows: readonly Observation[]): LearningEvent[] {
  return rows.map(({ id, type, data, at }) => ({ session, id, type, data, at }));
}
export function sameStream(a: Stream['info'], b: Stream['info']) {
  return (
    a.gameId === b.gameId &&
    a.skillId === b.skillId &&
    a.content?.id === b.content?.id &&
    a.content?.revision === b.content?.revision
  );
}
function equalEvent(a: Observation, b: Observation) {
  return (
    a.id === b.id &&
    a.sequence === b.sequence &&
    a.at === b.at &&
    a.type === b.type &&
    Object.keys(a.data).length === Object.keys(b.data).length &&
    Object.keys(a.data).every((k) => Object.hasOwn(b.data, k) && a.data[k] === b.data[k])
  );
}

export function restore(
  session: string,
  rows: RecordVersion[],
  provider: ActivityProvider
): Result<Stream | null> {
  let stream: Stream | null = null;
  const ids = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const document = readStoredBatch(row.payload);
    if (!document.ok) return fail(document.reason === 'future' ? 'future' : 'corrupt');
    if (row.revision !== index + 1) return fail('corrupt');
    const { events, ...info } = document.value.value;
    if (!stream) {
      const activity = provider(info.gameId, info.skillId);
      if (!activity) return fail('unsupported');
      stream = { info, events: [], activity };
    }
    if (!sameStream(stream.info, info)) return fail('corrupt');
    for (const event of events) {
      if (event.sequence !== stream.events.length + 1 || ids.has(event.id)) return fail('corrupt');
      ids.add(event.id);
      stream.events.push(event);
    }
  }
  if (stream) {
    const events = learningEvents(session, stream.events);
    const { activity, info } = stream;
    if (!acceptsEvents(activity, events, info.content) || activity.consistent?.(events) === false)
      return fail('corrupt');
  }
  return ok(stream);
}

export type Receipt = { accepted: number; duplicates: number; nextSequence: number };
// גם בשחזור מלא וגם בהמשך מאותה נקודה משתמשים באותם כללי כפילות וסדר.
export function selectFresh(
  position: number,
  known: readonly Observation[],
  events: readonly Observation[]
): Result<Observation[]> {
  const ids = new Set(known.map((e) => e.id));
  const bySequence = new Map(known.map((e) => [e.sequence, e]));
  const fresh: Observation[] = [];
  for (const event of [...events].sort((a, b) => a.sequence - b.sequence)) {
    const previous = bySequence.get(event.sequence);
    if (previous) {
      if (!equalEvent(previous, event)) return fail('conflict', position + 1);
      continue;
    }
    if (event.sequence <= position) return fail('corrupt');
    if (ids.has(event.id)) return fail('conflict', position + 1);
    if (event.sequence !== position + fresh.length + 1) return fail('gap', position + 1);
    ids.add(event.id);
    bySequence.set(event.sequence, event);
    fresh.push(event);
  }
  return ok(fresh);
}

export function planBatch(
  session: string,
  stream: Stream | null,
  input: Batch,
  provider: ActivityProvider,
  content?: Publication
): Result<{ write?: Batch; receipt: Receipt }> {
  const { events, ...info } = input;
  if (stream && !sameStream(stream.info, info)) return fail('conflict');
  const activity = stream?.activity ?? provider(info.gameId, info.skillId);
  if (!activity) return fail('unsupported');
  const known = stream?.events ?? [];
  const plan = selectFresh(known.length, known, events);
  if (!plan.ok) return plan;
  const fresh = plan.value;
  if (
    !acceptsEvents(activity, learningEvents(session, fresh), info.content, content) ||
    activity.consistent?.(learningEvents(session, [...known, ...fresh])) === false
  )
    return fail('invalid');
  return ok({
    write: fresh.length ? { ...info, events: fresh } : undefined,
    receipt: {
      accepted: fresh.length,
      duplicates: events.length - fresh.length,
      nextSequence: known.length + fresh.length + 1
    }
  });
}

// המזהה נשמר מהטרקר. את המספור מקצים בעת הקליטה המקומית, לפני שידור חוזר.
export function fromTracker(
  session: string,
  info: Omit<Batch, 'events'>,
  events: readonly LearningEvent[],
  firstSequence: number
): Result<Batch> {
  if (events.some((e) => e.session !== session)) return fail('invalid');
  const input = {
    ...info,
    events: events.map(({ id, type, data, at }, i) => ({
      id,
      type,
      data,
      at,
      sequence: firstSequence + i
    }))
  };
  return batch.allows(input) ? ok(input) : fail('invalid');
}

export function project(session: string, stream: Stream, detail: boolean, canReadTyping: boolean) {
  const { info, events, activity } = stream;
  if (!detail)
    return {
      ...info,
      count: events.length,
      metrics: activity.summarize(learningEvents(session, events))
    };
  const visible = events.filter((e) => canReadTyping || !activity.sensitive?.({ ...e, session }));
  return { ...info, events: visible, redacted: visible.length !== events.length };
}

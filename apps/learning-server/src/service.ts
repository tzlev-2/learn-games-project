import {
  allowed,
  assign,
  batch,
  defaultActivities,
  draft,
  fail,
  project,
  library,
  correctedWords,
  wordysEvaluatorVersion,
  letterSummary,
  letterEvaluatorVersion,
  readStoredBatch,
  ok,
  personalize,
  planBatch,
  planContinuation,
  recover,
  publish,
  readEdition,
  restore,
  type ActivityProvider,
  type Batch,
  type ContentStore,
  type Key,
  type MediaPolicy,
  type Principal,
  type Publication,
  type Result,
  type Stores
} from 'learning-platform';

export type Dependencies = Stores & {
  activities?: ActivityProvider;
  includeReport?: boolean;
  media?: MediaPolicy;
  /** הרשימה שמכשיר מקבל, כשהיא שונה מרשימת ההקצאות שהמורה רואה. */
  deviceContent?: ContentStore['list'];
  now?: () => number;
};
const maxBytes = 128 * 1024;
const encoder = new TextEncoder();

export function services({
  content,
  tracking,
  activities = defaultActivities,
  includeReport = false,
  media,
  deviceContent = content.list,
  now = Date.now
}: Dependencies) {
  async function load(key: Key, revision?: number) {
    const row = await content.get(key, revision);
    return row.ok ? readEdition(row.value) : row;
  }

  async function save(actor: Principal, key: Key, expected: number, data: Publication) {
    if (encoder.encode(JSON.stringify(data)).length > maxBytes) return fail('too_large');
    // לא מסתירים גרסה מסכמה שעדיין אין לנו דרך לקרוא.
    if (expected > 0) {
      const current = await load(key);
      if (!current.ok) return current.reason === 'not_found' ? fail('conflict') : current;
      if (current.value.revision !== expected) return fail('conflict');
    }
    for (const item of data.items) {
      if (item.type === 'word' && item.image && !(await media?.(actor, key, item.image, 'image')))
        return fail('forbidden');
      if (item.audio && !(await media?.(actor, key, item.audio, 'audio'))) return fail('forbidden');
    }
    const result = await content.publish(key, expected, {
      schemaVersion: 1,
      subject: actor.subject,
      receivedAt: now(),
      value: data
    });
    if (!result.ok) return result;
    return result.value ? ok({ id: key.id, revision: expected + 1 }) : fail('conflict');
  }

  async function write(actor: Principal, key: Key, input: unknown) {
    if (!allowed(actor, key, key.learnerId ? 'content.publish' : 'library.publish'))
      return fail('forbidden');
    if (!publish.allows(input)) return fail('invalid');
    const data = draft(input);
    return data.ok ? save(actor, key, input.expectedRevision, data.value) : data;
  }

  async function copy(actor: Principal, key: Key, input: unknown) {
    const from = library(key.workspaceId);
    if (
      !key.learnerId ||
      !allowed(actor, key, 'content.publish') ||
      !allowed(actor, from, 'library.read')
    )
      return fail('forbidden');
    if (!assign.allows(input)) return fail('invalid');
    const base = await load({ ...from, id: input.source.id }, input.source.revision);
    if (!base.ok) return base;
    const data = personalize(base.value, input);
    return data.ok ? save(actor, key, input.expectedRevision, data.value) : data;
  }

  async function receive(actor: Principal, key: Key, input: unknown) {
    if (!key.learnerId || !allowed(actor, key, 'learning.record')) return fail('forbidden');
    if (!batch.allows(input)) return fail('invalid');
    if (encoder.encode(JSON.stringify(input)).length > maxBytes) return fail('too_large');
    let edition: Publication | undefined;
    if (input.content) {
      const linked = await load({ ...key, id: input.content.id }, input.content.revision);
      if (!linked.ok) return linked;
      edition = linked.value;
    }
    const stored = (value: Batch) => ({
      schemaVersion: 1 as const,
      subject: actor.subject,
      receivedAt: now(),
      value
    });
    const incremental = activities(input.gameId, input.skillId)?.continuation;
    // אם מכשיר נוסף הקדים את הבקשה, קריאה חוזרת מבחינה בין ניסיון חוזר לפיצול.
    for (let i = 0; i < 3; i++) {
      if (tracking.resume && incremental) {
        const snapshot = await tracking.resume(key, input.events);
        if (!snapshot.ok) return snapshot;
        if (snapshot.value) {
          const plan = planContinuation(key, snapshot.value, input, activities, edition);
          if (!plan.ok) return plan;
          const { write, receipt } = plan.value;
          if (!write) return ok(receipt);
          const saved = await tracking.append(
            key,
            write.checkpoint.revision - 1,
            stored(write.batch),
            write.checkpoint
          );
          if (!saved.ok) return saved;
          if (saved.value) return ok(receipt);
          continue;
        }
      }
      // יומן ישן, נקודה חסרה או פעילות הרחבה ללא כללי המשך.
      const rows = await tracking.history(key);
      if (!rows.ok) return rows;
      const state = restore(key.id, rows.value, activities);
      if (!state.ok) return state;
      const plan = planBatch(key.id, state.value, input, activities, edition);
      if (!plan.ok) return plan;
      const { write, receipt } = plan.value;
      if (incremental && tracking.resume && tracking.rebuild && state.value) {
        const checkpoint = recover(key, state.value, rows.value.length);
        if (!checkpoint.ok) return fail('corrupt');
        const rebuilt = await tracking.rebuild(key, rows.value, checkpoint.value);
        if (!rebuilt.ok) return rebuilt;
        if (rebuilt.value && !write) return ok(receipt);
        continue;
      }
      if (!write) return ok(receipt);
      const saved = await tracking.append(key, rows.value.length, stored(write));
      if (!saved.ok) return saved;
      if (saved.value) return ok(receipt);
    }
    return fail('conflict');
  }

  async function inspect(actor: Principal, key: Key, detail: boolean): Promise<Result<unknown>> {
    if (
      !key.learnerId ||
      !allowed(actor, key, detail ? 'learning.events.read' : 'learning.summary.read')
    )
      return fail('forbidden');
    const rows = await tracking.history(key);
    if (!rows.ok) return rows;
    const state = restore(key.id, rows.value, activities);
    if (!state.ok) return state;
    if (!state.value) return fail('not_found');
    const view = project(key.id, state.value, detail, allowed(actor, key, 'learning.typing.read'));
    if (detail || !includeReport) return ok(view);
    const latest = readStoredBatch(rows.value.at(-1)?.payload);
    if (!latest.ok) return fail('corrupt');
    const { info, events } = state.value;
    if (info.gameId === 'find-letter-game' && info.skillId === 'letter-recognition') {
      const letters = letterSummary(events);
      if (!letters.ok) return letters;
      return ok({
        ...view,
        updatedAt: latest.value.receivedAt,
        evaluatorVersion: letterEvaluatorVersion,
        letters: letters.value
      });
    }
    const spelling = info.gameId === 'wordys-game' && info.skillId === 'spelling';
    return ok({
      ...view,
      updatedAt: latest.value.receivedAt,
      ...(spelling
        ? { evaluatorVersion: wordysEvaluatorVersion, correctedWords: correctedWords(events) }
        : {})
    });
  }

  return {
    write,
    copy,
    receive,
    inspect,
    async read(actor: Principal, key: Key, revision?: number) {
      if (!allowed(actor, key, key.learnerId ? 'content.read' : 'library.read'))
        return fail('forbidden');
      return load(key, revision);
    },
    async list(actor: Principal, key: Key, domain: 'content' | 'sessions', after?: string) {
      const permit =
        domain === 'sessions'
          ? 'learning.summary.read'
          : key.learnerId
            ? 'content.read'
            : 'library.read';
      if (!allowed(actor, key, permit)) return fail('forbidden');
      if (domain === 'sessions') return tracking.list(key, after);
      const device = key.learnerId && !allowed(actor, key, 'content.publish');
      return (device ? deviceContent : content.list)(key, after);
    }
  };
}

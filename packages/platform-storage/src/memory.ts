import {
  fail,
  ok,
  questionKey,
  readCheckpoint,
  readStoredPublication,
  readStoredBatch,
  sameStream,
  type Checkpoint,
  type Stores,
  type Scope,
  type Key,
  type Observation,
  type RecordVersion,
  type Result
} from 'learning-platform';
import {
  learnerDigest,
  mediaDigest,
  mediaPlan,
  publicationDigests,
  removeFiles,
  sessionDigest,
  trackingDigests,
  validLearner,
  validSession
} from './erasure';
import { safe } from './queries';

function collection() {
  const data = new Map<string, Map<string, RecordVersion[]>>();
  const bucket = (scope: Scope) => JSON.stringify([scope.workspaceId, scope.learnerId]);
  const records = (key: Key) => data.get(bucket(key))?.get(key.id) ?? [];
  return {
    records,
    erase(scope: Scope) {
      const group = data.get(bucket(scope));
      data.delete(bucket(scope));
      return group?.keys() ?? [];
    },
    eraseSession(key: Key) {
      const group = data.get(bucket(key));
      group?.delete(key.id);
      if (!group?.size) data.delete(bucket(key));
    },
    *versions(workspaceId: string) {
      for (const [name, group] of data) {
        const [workspace, learnerId] = JSON.parse(name);
        if (workspace !== workspaceId) continue;
        for (const rows of group.values())
          for (const row of rows) yield { learnerId, payload: row.payload };
      }
    },
    append(key: Key, expected: number, payload: unknown) {
      const rows = records(key);
      if (rows.length !== expected) return false;
      const group = data.get(bucket(key)) ?? new Map<string, RecordVersion[]>();
      rows.push({ revision: expected + 1, payload });
      group.set(key.id, rows);
      data.set(bucket(key), group);
      return true;
    },
    async list(scope: Scope, after = '') {
      const group = data.get(bucket(scope));
      const ids = [...(group?.keys() ?? [])]
        .filter((id) => id > after)
        .sort()
        .slice(0, 100);
      return ok(ids.map((id) => ({ id, revision: group!.get(id)!.length })));
    }
  };
}

function eventIndex() {
  const ids = new Map<string, Observation>();
  const sequence = new Map<number, Observation>();
  const questions = new Map<string, Observation>();
  return {
    add(event: Observation) {
      ids.set(event.id, event);
      sequence.set(event.sequence, event);
      const q = questionKey(event);
      if (q) questions.set(q, event);
    },
    find(probes: readonly Observation[]) {
      const result = new Set<Observation>();
      for (const event of probes) {
        for (const hit of [
          ids.get(event.id),
          sequence.get(event.sequence),
          questions.get(questionKey(event))
        ])
          if (hit) result.add(hit);
      }
      return [...result];
    }
  };
}
export function memory(): Stores {
  const c = collection(),
    t = collection();
  const stream = (key: Key) => JSON.stringify([key.workspaceId, key.learnerId, key.id]);
  const contentBlocked = new Set<string>();
  const trackingBlocked = new Set<string>();
  const erasing = new Map<string, string>();
  const blocked = (digest: string) => trackingBlocked.has(digest);
  const index = new Map<
    string,
    { checkpoint: Checkpoint; events: ReturnType<typeof eventIndex> }
  >();
  return {
    content: {
      list: c.list,
      mediaErased: (workspaceId, ref) =>
        safe(async () =>
          ok(contentBlocked.has(await mediaDigest({ workspaceId, learnerId: '' }, ref)))
        ),
      eraseLearner: ({ ...scope }, remove) =>
        safe(async () => {
          if (!validLearner(scope)) return fail('invalid');
          const learner = await learnerDigest(scope);
          const workspace = scope.workspaceId;
          if (contentBlocked.has(learner)) return ok(true);
          const current = erasing.get(workspace);
          if (current && current !== learner) return fail('conflict');
          erasing.set(workspace, learner);
          const plan = mediaPlan();
          for (const row of c.versions(workspace)) {
            const added = plan.include(row.learnerId === scope.learnerId, row.payload);
            if (!added.ok) return added;
          }
          const refs = plan.exclusive();
          const media = await Promise.all(refs.map((ref) => mediaDigest(scope, ref)));
          if (contentBlocked.has(learner)) return ok(true);
          for (const digest of media) contentBlocked.add(digest);
          const removed = await removeFiles(refs, remove);
          if (!removed.ok) return removed;
          if (erasing.get(workspace) === learner) {
            c.erase(scope);
            contentBlocked.add(learner);
            erasing.delete(workspace);
          }
          return ok(true);
        }),
      publish: ({ ...key }, expected, payload) =>
        safe(async () => {
          const doc = readStoredPublication(structuredClone(payload));
          if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'invalid');
          const digests = await publicationDigests(key, doc.value.value);
          if (digests.some((digest) => contentBlocked.has(digest))) return fail('forbidden');
          if (erasing.has(key.workspaceId)) return fail('conflict');
          return ok(c.append(key, expected, doc.value));
        }),
      async get(key, revision) {
        const rows = c.records(key);
        const row = rows[(revision ?? rows.length) - 1];
        if (!row) return ok(null);
        const doc = readStoredPublication(row.payload);
        if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
        return ok({ revision: row.revision, payload: structuredClone(doc.value) });
      }
    },
    tracking: {
      list: t.list,
      eraseLearner: ({ ...scope }) =>
        safe(async () => {
          if (!validLearner(scope)) return fail('invalid');
          trackingBlocked.add(await learnerDigest(scope));
          for (const id of t.erase(scope)) index.delete(stream({ ...scope, id }));
          return ok(true);
        }),
      eraseSession: ({ ...key }, expected) =>
        safe(async () => {
          if (!validSession(key, expected)) return fail('invalid');
          const digest = await sessionDigest(key);
          if (t.records(key).length !== expected) return ok(false);
          trackingBlocked.add(digest);
          index.delete(stream(key));
          t.eraseSession(key);
          return ok(true);
        }),
      async resume(key, probes) {
        const current = index.get(stream(key));
        if (!current) {
          if (t.records(key).length) return ok(null);
          if ((await trackingDigests(key)).some(blocked)) return fail('forbidden');
          return ok({ checkpoint: null, matches: [] });
        }
        const state = readCheckpoint(key, current.checkpoint);
        if (!state.ok) return state;
        if (state.value.revision !== t.records(key).length) return ok(null);
        return ok(
          structuredClone({ checkpoint: state.value, matches: current.events.find(probes) })
        );
      },
      async rebuild(key, rows, checkpoint) {
        const state = readCheckpoint(key, checkpoint);
        if (!state.ok) return state;
        const records = t.records(key);
        if (records.length !== rows.length || records.length !== checkpoint.revision)
          return ok(false);
        const events = eventIndex();
        for (const row of records) {
          const doc = readStoredBatch(row.payload);
          if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
          doc.value.value.events.forEach(events.add);
        }
        index.set(stream(key), { checkpoint: structuredClone(state.value), events });
        return ok(true);
      },
      append: ({ ...key }, expected, payload, checkpoint) =>
        safe(async () => {
          if ((await trackingDigests(key)).some(blocked)) return fail('forbidden');
          const doc = readStoredBatch(structuredClone(payload));
          if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'invalid');
          if (!checkpoint) return ok(t.append(key, expected, doc.value));
          const state = readCheckpoint(key, structuredClone(checkpoint));
          if (!state.ok) return state;
          const batch = doc.value.value;
          if (
            state.value.revision !== expected + 1 ||
            !sameStream(state.value.info, batch) ||
            state.value.position !== batch.events.at(-1)?.sequence
          )
            return fail('invalid');
          // אין המתנה בין ההשוואה לעדכון המפות. כל הקלט נבדק והועתק מראש.
          const events = index.get(stream(key))?.events ?? eventIndex();
          if (!t.append(key, expected, doc.value)) return ok(false);
          batch.events.forEach(events.add);
          index.set(stream(key), { checkpoint: state.value, events });
          return ok(true);
        }),
      async history(key): Promise<Result<RecordVersion[]>> {
        const rows = t.records(key);
        for (const row of rows) {
          const doc = readStoredBatch(row.payload);
          if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
        }
        return ok(structuredClone(rows));
      }
    }
  };
}

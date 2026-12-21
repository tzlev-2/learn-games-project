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

function collection() {
  const data = new Map<string, Map<string, RecordVersion[]>>();
  const bucket = (scope: Scope) => JSON.stringify([scope.workspaceId, scope.learnerId]);
  const records = (key: Key) => data.get(bucket(key))?.get(key.id) ?? [];
  return {
    records,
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
  const index = new Map<
    string,
    { checkpoint: Checkpoint; events: ReturnType<typeof eventIndex> }
  >();
  return {
    content: {
      list: c.list,
      async publish(key, expected, payload) {
        const doc = readStoredPublication(payload);
        if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'invalid');
        return ok(c.append(key, expected, structuredClone(doc.value)));
      },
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
      async resume(key, probes) {
        const current = index.get(stream(key));
        if (!current)
          return t.records(key).length ? ok(null) : ok({ checkpoint: null, matches: [] });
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
      async append(key, expected, payload, checkpoint) {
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
      },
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

import assert from 'node:assert/strict';
import { Database } from 'bun:sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { services } from '../src/service';
import type { Principal } from 'learning-platform';

// מודדים את הנתונים שהמתאם מסר לשירות הקליטה. אין תלות בשעון או במטמון של המסד.
export async function measureIngestion() {
  const db = new Database(':memory:');
  const counts = {
    replays: 0,
    batches: 0,
    events: 0,
    lookups: 0,
    bytes: 0,
    sqlRows: 0,
    sqlBytes: 0,
    sourceRows: 0,
    sourceEvents: 0
  };
  const bytes = (data: unknown) => new TextEncoder().encode(JSON.stringify(data)).length;
  const plans = new Set<string>();
  const query = db.query.bind(db);
  // מודדים בנפרד תוצאות SELECT, כולל אצוות שנקראו לצורך השוואה לפי מזהה.
  db.query = new Proxy(db.query, {
    apply(target, receiver, args: [string]) {
      const [sql] = args;
      const statement = Reflect.apply(target, receiver, args);
      if (!/^(SELECT|WITH) /.test(sql)) return statement;
      return new Proxy(statement, {
        get(stmt, name) {
          if (name !== 'all') return Reflect.get(stmt, name);
          return (...params: (number | string)[]) => {
            if (sql.includes('event_id IN') && !plans.has(sql)) {
              const plan = query<{ detail: string }, (number | string)[]>(
                'EXPLAIN QUERY PLAN ' + sql
              ).all(...params);
              assert.ok(
                plan.some((row) => row.detail.includes('event_id=?')),
                'expected point lookup on event_id'
              );
              plans.add(sql);
            }
            const rows = stmt.all(...params);
            counts.sqlRows += rows.length;
            counts.sqlBytes += bytes(rows);
            if (/^SELECT revision,payload FROM lg_tracking_v1/.test(sql)) {
              counts.sourceRows += rows.length;
              for (const row of rows) {
                assert.ok(
                  row &&
                    typeof row === 'object' &&
                    'payload' in row &&
                    typeof row.payload === 'string'
                );
                counts.sourceEvents += JSON.parse(row.payload).value.events.length;
              }
            }
            return rows;
          };
        }
      });
    }
  });
  const stores = sqlite(db, ['tracking']);
  const actor: Principal = {
    subject: 'device',
    workspaceId: 'demo',
    learners: ['a'],
    permissions: ['learning.record']
  };
  const key = { workspaceId: 'demo', learnerId: 'a', id: 'measurement' };

  const tracking = new Proxy(stores.tracking, {
    get(target, name, receiver) {
      const read = Reflect.get(target, name, receiver);
      if (typeof read !== 'function' || (name !== 'history' && name !== 'resume')) return read;
      return async (...args: unknown[]) => {
        const result = await read(...args);
        assert.ok(result.ok);
        counts.bytes += bytes(result.value);
        if (name === 'history') {
          counts.replays++;
          for (const row of result.value) {
            counts.batches++;
            counts.events += row.payload.value.events.length;
          }
        } else counts.lookups++;
        return result;
      };
    }
  });
  const svc = services({ ...stores, tracking, now: () => 10 });
  const info = { schemaVersion: 1, gameId: 'wordys-game', skillId: 'spelling' };
  const event = (sequence: number) => ({
    id: 'e' + sequence,
    sequence,
    at: sequence,
    type: 'word.started',
    data: { word: 'example', beginner: false }
  });
  try {
    for (let i = 0; i < 100; i++) {
      const events = Array.from({ length: 20 }, (_, j) => event(i * 20 + j + 1));
      const result = await svc.receive(actor, key, { ...info, events });
      assert.deepEqual(result, {
        ok: true,
        value: { accepted: 20, duplicates: 0, nextSequence: i * 20 + 21 }
      });
    }
    const writes = { ...counts };
    assert.deepEqual(await svc.receive(actor, key, { ...info, events: [event(1)] }), {
      ok: true,
      value: { accepted: 0, duplicates: 1, nextSequence: 2001 }
    });
    return { writes, withRetry: counts };
  } finally {
    db.close();
  }
}

if (import.meta.main) console.log(JSON.stringify(await measureIngestion()));

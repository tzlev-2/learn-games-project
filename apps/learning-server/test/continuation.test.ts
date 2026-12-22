import { expect, test } from 'bun:test';
import { Database } from 'bun:sqlite';
import { memory } from 'platform-storage/memory';
import { sqlite } from 'platform-storage/sqlite';
import { type Principal, type Stores, type Observation } from 'learning-platform';
import { decide, replay, response, type Action } from '../../../packages/learning-engine/src/index';
import { reading } from '../../../packages/learning-engine/src/reading';
import { services } from '../src/service';
import { attempt } from './letter-fixture';

const actor: Principal = {
  subject: 'teacher',
  workspaceId: 'w',
  learners: ['a'],
  permissions: ['learning.record', 'learning.events.read', 'learning.summary.read']
};
const key = { workspaceId: 'w', learnerId: 'a', id: 's' };

function compare(stores: Stores, gameId: string, skillId: string) {
  const full = memory();
  const replayOnly = services({ ...full, tracking: { ...full.tracking, resume: undefined } });
  let histories = 0;
  const incremental = services({
    ...stores,
    tracking: {
      ...stores.tracking,
      history(key) {
        histories++;
        return stores.tracking.history(key);
      }
    }
  });
  return {
    async receive(events: Observation[], ok = true) {
      const input = { schemaVersion: 1, gameId, skillId, events };
      const expected = await replayOnly.receive(actor, key, input);
      expect(expected.ok).toBe(ok);
      expect(await incremental.receive(actor, key, input)).toEqual(expected);
    },
    async verify() {
      expect(histories).toBe(0);
      for (const detail of [false, true])
        expect(await incremental.inspect(actor, key, detail)).toEqual(
          await replayOnly.inspect(actor, key, detail)
        );
    }
  };
}

test('assessment continuation keeps the selected task across pauses, retries and divergent answers', async () => {
  const db = new Database(':memory:');
  const log = compare(sqlite(db), 'find-letter-game', 'reading-baseline');
  const actions: Action[] = [];
  const events: Observation[] = [];
  async function add(action: Action) {
    const sequence = events.length + 1;
    const event = { ...action, id: 'e' + sequence, sequence, at: 1 };
    if (action.type === 'assessment.response') {
      await log.receive(
        [{ ...event, data: { ...action.data, correct: !action.data.correct } }],
        false
      );
    }
    await log.receive(events.length ? [event, events[0], event] : [event]);
    actions.push(action);
    events.push(event);
  }
  try {
    await add({ type: 'assessment.start', data: { version: 1, seed: 37, curriculum: reading.id } });
    for (let step = 0; step < 15; step++) {
      await add({ type: 'assessment.pause', data: { step } });
      await add({ type: 'assessment.resume', data: { step } });
      const state = replay(actions, reading)!;
      const task = decide(state, reading);
      if (task.kind !== 'task') throw Error('task');
      await add(
        response(state, task, {
          choice: task.target,
          elapsed: 3,
          assisted: false,
          manual: false,
          repeats: 0
        })
      );
    }
    await log.receive([events[0], events[1], events.at(-1)!]);
    await log.receive([{ ...events[1], sequence: events.length + 1, id: 'new' }], false);
    await log.verify();
  } finally {
    db.close();
  }
});

test('indexed attempts agree with replay across old and recent questions and the 100-event boundary', async () => {
  const db = new Database(':memory:');
  try {
    const log = compare(sqlite(db), 'find-letter-game', 'letter-recognition');
    const question = (sequence: number, attempt: number, n: number) => ({
      id: 'id' + sequence,
      sequence,
      at: 1,
      type: 'question.attempt',
      data: {
        question: n === 0 ? '' : 'q' + n,
        attempt,
        selected: 'b',
        target: 'a',
        correct: false,
        elapsedMs: 1
      }
    });
    for (let turn = 0; turn < 12; turn++) {
      await log.receive(
        Array.from({ length: 100 }, (_, i) => question(100 * turn + i + 1, turn + 1, i)).reverse()
      );
    }
    await log.receive([question(1201, 2, 0)], false);
    await log.receive([question(1, 1, 0), question(1201, 13, 0), question(1202, 14, 0)]);
    await log.verify();
  } finally {
    db.close();
  }
});

test('enriched boards resume at the last attempt without fetching the journal', async () => {
  const db = new Database(':memory:');
  try {
    const log = compare(sqlite(db), 'find-letter-game', 'letter-recognition');
    const first = attempt(1, 'a', 1, 'ga');
    await log.receive([first]);
    const second = attempt(2, 'a', 2, 'da');
    await log.receive([second]);
    await log.receive(Array.from({ length: 100 }, (_, i) => attempt(i + 3, 'q' + i, 1, 'ba')));
    const fixed = attempt(103, 'a', 3, 'ba');
    const changed = { ...fixed, data: { ...fixed.data, board: '["ba","ga","da"]' } };
    await log.receive([first, changed], false);
    await log.receive([first, fixed, fixed]);
    await log.receive([first, second, fixed]);
    await log.receive([attempt(104, 'a', 4, 'ba')], false);
    await log.verify();
  } finally {
    db.close();
  }
});

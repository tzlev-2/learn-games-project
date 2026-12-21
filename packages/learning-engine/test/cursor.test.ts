import { expect, it } from 'bun:test';
import {
  advanceAssessment,
  decide,
  readAssessmentCursor,
  replay,
  response,
  type Action,
  type AssessmentCursor,
  type Curriculum
} from '../src';
import { reading } from '../src/reading';

const start: Action = {
  type: 'assessment.start',
  data: { version: 1, curriculum: reading.id, seed: 65535 }
};

function branches(actions: Action[], curriculum: Curriculum): Action[] {
  const full = replay(actions, curriculum)!;
  const step = full.responses.length;
  const task = decide(full, curriculum);
  const candidates: Action[] = [
    start,
    { type: 'assessment.pause', data: { step } },
    { type: 'assessment.resume', data: { step } },
    { type: 'assessment.finish', data: { step } },
    { type: 'assessment.finish', data: { step: step + 1 } }
  ];
  if (task.kind === 'task') {
    for (const [choice, assisted] of [
      [task.target, false],
      [task.target, true],
      [(task.target + 1) % task.options.length, false],
      [-1, false],
      [task.options.length, false]
    ] as const) {
      candidates.push(
        response(full, task, { choice, assisted, elapsed: 10, repeats: 0, manual: false })
      );
    }
  }
  return candidates;
}

// לכל מצב נגיש שומרים מסלול מייצג אחד. בהשהיה ידנית אפשר לחזור לאותו מצב שוב ושוב.
function explore(curriculum: Curriculum) {
  const initial = advanceAssessment(undefined, [start], curriculum)!;
  const seen = new Set([JSON.stringify(initial)]);
  const queue: { cursor: AssessmentCursor; actions: Action[] }[] = [
    { cursor: initial, actions: [start] }
  ];
  for (const { cursor, actions } of queue) {
    const restored = readAssessmentCursor(JSON.parse(JSON.stringify(cursor)), curriculum);
    expect(restored).toEqual(cursor);
    expect(advanceAssessment(undefined, actions, curriculum)).toEqual(cursor);
    expect(decide(cursor, curriculum)).toEqual(decide(replay(actions, curriculum)!, curriculum));
    for (const event of branches(actions, curriculum)) {
      const history = [...actions, event];
      const next = advanceAssessment(Object.freeze(cursor), [event], curriculum);
      const full = replay(history, curriculum);
      expect(!!next).toBe(!!full);
      if (!next || !full) continue;
      expect(decide(next, curriculum)).toEqual(decide(full, curriculum));
      const key = JSON.stringify(next);
      if (!seen.has(key)) {
        seen.add(key);
        queue.push({ cursor: next, actions: history });
      }
    }
  }
  return seen;
}

it('matches replay at every reachable counter state, including cross-stage skips and pauses', () => {
  const seen = explore(reading);
  const initial = advanceAssessment(undefined, [start], reading)!;
  for (let stage = 0; stage <= reading.stages.length; stage++) {
    for (let attempts = 0; attempts <= 5; attempts++) {
      for (let passed = 0; passed <= 2; passed++) {
        for (let skipped = 0; skipped <= 3; skipped++) {
          for (const paused of [true, false]) {
            for (const ended of [true, false]) {
              const candidate = {
                ...initial,
                step: 3 * stage + attempts,
                attempts,
                passed,
                skipped,
                paused,
                ended
              };
              expect(!!readAssessmentCursor(candidate, reading)).toBe(
                seen.has(JSON.stringify(candidate))
              );
            }
          }
        }
      }
    }
  }
});

it('matches replay with repeated skills and too few items to advance', () => {
  const [first, second] = reading.stages;
  explore({ ...reading, stages: [first, first, { ...second, items: second.items.slice(0, 2) }] });
  explore({ ...reading, stages: [] });
});

it('rejects invalid starts, corrupted counters, incorrect answers and version changes', () => {
  const cursor = advanceAssessment(undefined, [start], reading)!;
  expect(advanceAssessment(undefined, [], reading)).toBeUndefined();
  expect(advanceAssessment(undefined, [start], { ...reading, id: 'other' })).toBeUndefined();
  expect(advanceAssessment(cursor, [], reading)).toEqual(cursor);
  const task = decide(cursor, reading);
  if (task.kind !== 'task') throw Error('task expected');
  const answer = response(cursor, task, {
    choice: task.target,
    assisted: false,
    elapsed: 5,
    repeats: 0,
    manual: true
  });
  const invalidFields: Record<string, string | boolean | number>[] = [
    { correct: false },
    { step: 1 },
    { skill: 'other' },
    { item: 'other' },
    { reason: 'advance' },
    { size: 2 },
    { choice: -2 },
    { selected: 'other' },
    { unknown: true }
  ];
  for (const patch of invalidFields) {
    const invalid = { ...answer, data: { ...answer.data, ...patch } };
    expect(replay([start, invalid], reading)).toBeUndefined();
    expect(advanceAssessment(cursor, [invalid], reading)).toBeUndefined();
  }
  expect(advanceAssessment({ ...cursor, attempts: 1 }, [], reading)).toBeUndefined();
  for (const patch of [
    { schemaVersion: undefined },
    { schemaVersion: 0 },
    { schemaVersion: 2 },
    { responses: [] },
    { curriculum: 'other' },
    { seed: -1 },
    { seed: 65536 },
    { paused: 1 },
    { ended: 'true' },
    { step: 1 },
    { attempts: 1 },
    { attempts: 6, step: 6 },
    { passed: -1 },
    { skipped: 4 },
    { step: 1.5 },
    { step: Number.MAX_SAFE_INTEGER },
    { step: Infinity }
  ]) {
    const raw = { ...cursor, ...patch };
    expect(readAssessmentCursor(raw, reading)).toBeUndefined();
  }
});

it('retains a fixed set of scalar fields through a long series of breaks', () => {
  const pair: Action[] = [
    { type: 'assessment.pause', data: { step: 0 } },
    { type: 'assessment.resume', data: { step: 0 } }
  ];
  const initial = advanceAssessment(undefined, [start], reading)!;
  const breaks = Array.from({ length: 2000 }, () => pair).flat();
  const after = advanceAssessment(initial, breaks, reading)!;
  expect(after).toEqual(initial);
  expect(Object.values(after).every((v) => typeof v !== 'object')).toBe(true);
  expect(decide(after, reading)).toEqual(decide(replay([start, ...breaks], reading)!, reading));
});

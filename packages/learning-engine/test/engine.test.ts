import { it, expect } from 'bun:test';
import { advanceAssessment, decide, replay, report, response, type Action } from '../src';
import { reading } from '../src/reading';
const start: Action = {
  type: 'assessment.start',
  data: { version: 1, curriculum: reading.id, seed: 123 }
};
const read = (actions: Action[]) => replay(actions, reading)!;
function reply(actions: Action[], mode = 'correct') {
  const state = read(actions);
  const task = decide(state, reading);
  if (task.kind !== 'task') throw Error('task expected');
  const choice =
    mode === 'skip' ? -1 : mode === 'wrong' ? (task.target + 1) % task.options.length : task.target;
  const event = response(state, task, {
    choice,
    assisted: mode === 'help',
    manual: false,
    elapsed: 100,
    repeats: 0
  });
  actions.push(event);
  return task;
}
it('visits all five skills with distinct options, stable replay and no automatic training', () => {
  const actions: Action[] = [start];
  for (let i = 0; i < 15; i++) {
    const expected = decide(read(actions), reading);
    const task = reply(actions);
    expect(expected).toEqual(task);
    expect(new Set(task.options).size).toBe(task.options.length);
    expect(task.options[task.target]).toBe(task.item.options[0]);
  }
  expect(decide(read(actions), reading)).toEqual({ kind: 'finish', reason: 'complete' });
  expect(report(read(actions), reading).every((r) => r.correct === 3)).toBe(true);
});
it('keeps assistance and reduced boards separate and rejects inconsistent outcomes', () => {
  const a: Action[] = [start];
  reply(a, 'help');
  reply(a, 'wrong');
  reply(a);
  expect(reply(a).options.length).toBe(2);
  reply(a);
  expect(report(read(a), reading)[0]).toMatchObject({
    attempts: 2,
    correct: 1,
    reduced: 2,
    assisted: 1
  });
  expect(decide(read(a), reading)).toEqual({ kind: 'finish', reason: 'check' });
  const invalid = structuredClone(a);
  if (invalid[1].type === 'assessment.response') invalid[1].data.correct = false;
  expect(read(invalid)).toBeUndefined();
  expect(read([...a, a[1]])).toBeUndefined();
});
it('pauses on missing responses and retains the next item across manual breaks', () => {
  const a: Action[] = [start];
  const before = decide(read(a), reading);
  a.push(
    { type: 'assessment.pause', data: { step: 0 } },
    { type: 'assessment.resume', data: { step: 0 } }
  );
  expect(decide(read(a), reading)).toEqual(before);
  reply(a, 'skip');
  reply(a, 'skip');
  expect(decide(read(a), reading).kind).toBe('pause');
  a.push({ type: 'assessment.resume', data: { step: 2 } });
  reply(a, 'skip');
  expect(decide(read(a), reading)).toEqual({ kind: 'finish', reason: 'noResponse' });
  expect(report(read(a), reading)[0].attempts).toBe(0);
});
it('prevents a fixed position from passing any three-item block', () => {
  for (const seed of [0, 1, 257, 65535]) {
    const actions: Action[] = [
      { type: 'assessment.start', data: { version: 1, curriculum: reading.id, seed } }
    ];
    let cursor = advanceAssessment(undefined, actions, reading)!;
    for (const stage of reading.stages) {
      const tasks = Array.from({ length: 3 }, () => {
        const task = reply(actions);
        expect(decide(cursor, reading)).toEqual(task);
        cursor = advanceAssessment(cursor, [actions.at(-1)!], reading)!;
        return task;
      });
      expect(tasks.every((t) => t.skill === stage.skill)).toBe(true);
      expect(new Set(tasks.map((t) => t.target)).size).toBe(3);
    }
  }
});

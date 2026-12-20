import type { Signal } from 'learning-core';
import { assessment } from './schemas/v1';
export { assessment };

export type Item = { id: string; prompt: string; speech: string; options: readonly string[] };
export type Stage = { skill: string; items: readonly Item[] };
export type Curriculum = { id: string; stages: readonly Stage[] };
export type Action = typeof assessment.infer;
type Response = Extract<Action, { type: 'assessment.response' }>['data'];
export type State = { seed: number; responses: Response[]; paused: boolean; ended: boolean };
export type Decision =
  | { kind: 'finish'; reason: 'complete' | 'check' | 'teacher' | 'noResponse' }
  | { kind: 'pause' }
  | {
      kind: 'task';
      item: Item;
      skill: string;
      options: string[];
      target: number;
      reason: Response['reason'];
    };

function shuffle<T>(values: T[], seed: number) {
  let x = seed;
  for (let i = values.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((x / 4294967296) * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
}

// ההחלטה משוחזרת מאותו זרע ומאותן תשובות גם אחרי סגירת הדפדפן.
// שני ניסיונות קלים יותר בודקים את השפעת העומס ואינם מעלים רמה.
export function decide(state: State, curriculum: Curriculum): Decision {
  if (state.ended) return { kind: 'finish', reason: 'teacher' };
  const log = state.responses;
  if (log.length >= 3 && log.slice(-3).every((r) => r.choice === -1))
    return { kind: 'finish', reason: 'noResponse' };
  if (state.paused) return { kind: 'pause' };
  for (const stage of curriculum.stages) {
    const attempts = log.filter((r) => r.skill === stage.skill);
    const n = attempts.length;
    const passed = attempts.filter((r) => r.correct && !r.assisted).length;
    if (n === 3 && passed >= 2) continue;
    if (n >= 5 || !stage.items[n]) return { kind: 'finish', reason: 'check' };
    const item = stage.items[n];
    const options = item.options.slice(0, n >= 3 ? 2 : 4);
    // שלושת הפריטים הראשונים בכל שלב משתמשים בלוחות באותו גודל.
    // מיקום קבוע אינו יכול להספיק למעבר. שאר האפשרויות מעורבבות בנפרד.
    const positions = options.map((_, i) => i);
    const block = log.length - n + (n >= 3 ? 3 : 0);
    shuffle(positions, state.seed + 7919 * (block + 1));
    const target = positions[(n >= 3 ? n - 3 : n) % positions.length];
    const correct = options.shift()!;
    shuffle(options, state.seed + 3571 * (log.length + 1));
    options.splice(target, 0, correct);
    return {
      kind: 'task',
      item,
      skill: stage.skill,
      options,
      target,
      reason: n >= 3 ? 'simplify' : n ? 'confirm' : log.length ? 'advance' : 'probe'
    };
  }
  return { kind: 'finish', reason: 'complete' };
}

export function response(
  state: State,
  task: Extract<Decision, { kind: 'task' }>,
  input: Pick<Response, 'choice' | 'elapsed' | 'repeats' | 'assisted' | 'manual'>
): Action {
  return {
    type: 'assessment.response',
    data: {
      ...input,
      step: state.responses.length,
      skill: task.skill,
      item: task.item.id,
      size: task.options.length,
      reason: task.reason,
      selected: task.options[input.choice] ?? '',
      correct: input.choice === task.target
    }
  };
}

// כל פעולה נבדקת גם מול המשימה שהייתה אמורה להופיע באותו צעד.
export function replay(events: readonly Signal[], curriculum: Curriculum): State | undefined {
  let state: State | undefined;
  for (const event of events) {
    if (!assessment.allows(event)) return;
    if (event.type === 'assessment.start') {
      if (state || event.data.curriculum !== curriculum.id) return;
      state = { seed: event.data.seed, responses: [], paused: false, ended: false };
      continue;
    }
    if (!state || event.data.step !== state.responses.length) return;
    const task = decide(state, curriculum);
    if (task.kind === 'finish') return;
    if (event.type === 'assessment.finish') state.ended = true;
    else if (event.type === 'assessment.response') {
      const r = event.data;
      if (
        task.kind !== 'task' ||
        task.item.id !== r.item ||
        task.skill !== r.skill ||
        task.reason !== r.reason ||
        r.size !== task.options.length ||
        r.choice >= r.size ||
        r.selected !== (task.options[r.choice] ?? '') ||
        r.correct !== (task.target === r.choice)
      )
        return;
      state.responses.push(r);
      state.paused = r.choice === -1 && state.responses.at(-2)?.choice === -1;
    } else {
      if ((event.type === 'assessment.resume') !== state.paused) return;
      state.paused = !state.paused;
    }
  }
  return state;
}

export function report(state: State, curriculum: Curriculum) {
  return curriculum.stages.map(({ skill }) => {
    const rows = state.responses.filter((r) => r.skill === skill);
    const independent = rows.filter((r) => !r.assisted && r.choice >= 0 && r.reason !== 'simplify');
    return {
      skill,
      attempts: independent.length,
      correct: independent.filter((r) => r.correct).length,
      assisted: rows.filter((r) => r.assisted).length,
      skipped: rows.filter((r) => r.choice < 0).length,
      reduced: rows.filter((r) => r.reason === 'simplify' && r.correct && !r.assisted).length,
      reducedTotal: rows.filter((r) => r.reason === 'simplify').length
    };
  });
}

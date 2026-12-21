import type { Signal } from 'learning-core';
import { assessment } from './schemas/v1';
import { stageDecision, validResponse } from './task';
import { cursorDecision, type AssessmentCursor } from './cursor';

export { assessment };
export { advanceAssessment, readAssessmentCursor, type AssessmentCursor } from './cursor';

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

// ההחלטה משוחזרת מאותו זרע ומאותן תשובות גם אחרי סגירת הדפדפן.
// שני ניסיונות קלים יותר בודקים את השפעת העומס ואינם מעלים רמה.
export function decide(state: State | AssessmentCursor, curriculum: Curriculum): Decision {
  if ('schemaVersion' in state) return cursorDecision(state, curriculum);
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
    return stageDecision(stage, n, log.length, state.seed);
  }
  return { kind: 'finish', reason: 'complete' };
}

export function response(
  state: State | AssessmentCursor,
  task: Extract<Decision, { kind: 'task' }>,
  input: Pick<Response, 'choice' | 'elapsed' | 'repeats' | 'assisted' | 'manual'>
): Action {
  return {
    type: 'assessment.response',
    data: {
      ...input,
      step: 'step' in state ? state.step : state.responses.length,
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
      if (!validResponse(task, r)) return;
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

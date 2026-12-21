import type { Action, Decision, Stage } from './index';

function shuffle<T>(values: T[], seed: number) {
  let x = seed;
  for (let i = values.length - 1; i > 0; i--) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((x / 4294967296) * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
}

// השחזור המלא וההמשך משתמשים באותו סדר אפשרויות ובאותה בדיקת תשובה.
export function stageDecision(stage: Stage, n: number, step: number, seed: number): Decision {
  if (n >= 5 || !stage.items[n]) return { kind: 'finish', reason: 'check' };
  const item = stage.items[n];
  const options = item.options.slice(0, n >= 3 ? 2 : 4);
  // שלושת הפריטים הראשונים בכל שלב משתמשים בלוחות באותו גודל.
  // מיקום קבוע אינו יכול להספיק למעבר. שאר האפשרויות מעורבבות בנפרד.
  const positions = options.map((_, i) => i);
  const block = step - n + (n >= 3 ? 3 : 0);
  shuffle(positions, seed + 7919 * (block + 1));
  const target = positions[(n >= 3 ? n - 3 : n) % positions.length];
  const correct = options.shift()!;
  shuffle(options, seed + 3571 * (step + 1));
  options.splice(target, 0, correct);
  return {
    kind: 'task',
    item,
    skill: stage.skill,
    options,
    target,
    reason: n >= 3 ? 'simplify' : n ? 'confirm' : step ? 'advance' : 'probe'
  };
}

export function validResponse(
  task: Decision,
  r: Extract<Action, { type: 'assessment.response' }>['data']
): boolean {
  return (
    task.kind === 'task' &&
    task.item.id === r.item &&
    task.skill === r.skill &&
    task.reason === r.reason &&
    r.size === task.options.length &&
    r.choice < r.size &&
    r.selected === (task.options[r.choice] ?? '') &&
    r.correct === (task.target === r.choice)
  );
}

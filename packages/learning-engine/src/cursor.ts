import type { Signal } from 'learning-core';
import { readDocument } from 'learning-core/document';
import type { Curriculum, Decision, Stage } from './index';
import { cursorV1 } from './schemas/cursor-v1';
import { assessment } from './schemas/v1';
import { stageDecision, validResponse } from './task';

export type AssessmentCursor = typeof cursorV1.infer;

// בשחזור כל המופעים של מיומנות שעברה נחשבים גמורים.
function stagesOf(curriculum: Curriculum) {
  const seen = new Set<string>();
  return curriculum.stages.filter(({ skill }) => {
    if (seen.has(skill)) return false;
    seen.add(skill);
    return true;
  });
}

// כל שלב שעבר נמשך שלושה צעדים בדיוק. שלב שנכשל לעולם אינו מתקדם לבא.
function stageIndex({ step, attempts }: AssessmentCursor) {
  return (step - attempts) / 3;
}

function next(state: AssessmentCursor, stages: readonly Stage[]): Decision {
  if (state.ended) return { kind: 'finish', reason: 'teacher' };
  if (state.skipped === 3) return { kind: 'finish', reason: 'noResponse' };
  if (state.paused) return { kind: 'pause' };
  const stage = stages[stageIndex(state)];
  return stage
    ? stageDecision(stage, state.attempts, state.step, state.seed)
    : { kind: 'finish', reason: 'complete' };
}

export function cursorDecision(state: AssessmentCursor, curriculum: Curriculum): Decision {
  return next(state, stagesOf(curriculum));
}

function validCursor(
  state: unknown,
  curriculumId: string,
  stages: readonly Stage[]
): state is AssessmentCursor {
  if (!cursorV1.allows(state) || state.curriculum !== curriculumId) return false;
  const { attempts, passed, skipped, paused, ended } = state;
  const index = stageIndex(state);
  if (!Number.isInteger(index) || index < 0 || index > stages.length) return false;
  if (index === stages.length && attempts !== 0) return false;
  for (let i = 0; i <= index && i < stages.length; i++) {
    const stage = stages[i];
    for (let j = 0; j < (i === index ? attempts : 3); j++) {
      const item = stage.items[j];
      if (!stage.skill || !item?.id || item.options.length < 2) return false;
    }
  }

  // שלב שעבר יכול להסתיים בדילוג אחד בלבד. הצלחות בלוח המצומצם אינן נספרות.
  if (skipped > attempts + (index > 0 ? 1 : 0)) return false;
  if (passed > Math.max(0, attempts - skipped) || (attempts >= 3 && passed >= 2)) return false;
  if (skipped === 3) return paused && !ended;

  // ההשהיה האוטומטית קודמת לסיום שלב. אפשר לסיים ידנית במהלכה או להמשיך לסיום.
  const terminal = attempts === 5 || !stages[index]?.items[attempts];
  if (terminal) return (!paused && !ended) || (skipped === 2 && paused);
  return true;
}

/** קריאה של סמן שמור בגרסה המוכרת ובדיקת היתכנותו בתוכנית הנתונה. */
export function readAssessmentCursor(
  raw: unknown,
  curriculum: Curriculum
): AssessmentCursor | undefined {
  const document = readDocument(raw, { version: 1, schema: cursorV1 });
  if (!document.ok) return;
  return validCursor(document.value, curriculum.id, stagesOf(curriculum))
    ? document.value
    : undefined;
}

/** בודק רק את הפעולות החדשות ומחזיר סמן המשך בלי לשנות את הסמן הקודם. */
export function advanceAssessment(
  state: AssessmentCursor | undefined,
  events: readonly Signal[],
  curriculum: Curriculum
): AssessmentCursor | undefined {
  const stages = stagesOf(curriculum);
  if (state !== undefined && !validCursor(state, curriculum.id, stages)) return;
  let cursor = state;
  for (const event of events) {
    if (!assessment.allows(event)) return;
    if (event.type === 'assessment.start') {
      if (cursor || event.data.curriculum !== curriculum.id) return;
      cursor = {
        schemaVersion: 1,
        curriculum: curriculum.id,
        seed: event.data.seed,
        step: 0,
        attempts: 0,
        passed: 0,
        skipped: 0,
        paused: false,
        ended: false
      };
      continue;
    }
    if (!cursor || event.data.step !== cursor.step) return;
    const task = next(cursor, stages);
    if (task.kind === 'finish') return;
    if (event.type === 'assessment.finish') {
      cursor = { ...cursor, ended: true };
    } else if (event.type === 'assessment.response') {
      const r = event.data;
      if (!validResponse(task, r)) return;
      const attempts = cursor.attempts + 1;
      const passed = cursor.passed + Number(attempts <= 3 && r.correct && !r.assisted);
      const advance = attempts === 3 && passed >= 2;
      const skipped = r.choice === -1 ? cursor.skipped + 1 : 0;
      cursor = {
        ...cursor,
        step: cursor.step + 1,
        attempts: advance ? 0 : attempts,
        passed: advance ? 0 : passed,
        skipped,
        paused: skipped >= 2
      };
    } else {
      if ((event.type === 'assessment.resume') !== cursor.paused) return;
      cursor = { ...cursor, paused: !cursor.paused };
    }
  }
  return cursor;
}

import type { Observation } from './schemas/v1';

// גרסת חישוב הדוח נפרדת מפורמט האצווה, מאימות הרצף ומגרסת התוכן.
export const wordysEvaluatorVersion = 1;

/** מילה שהושלמה אחרי טעות באותו מופע נספרת פעם אחת. אין שימוש בתוכן ההקלדות. */
export function correctedWords(events: readonly Observation[]): number {
  let target: string | undefined;
  let missed = false;
  let corrections = 0;
  for (const { type, data } of events) {
    if (type === 'word.started') {
      target = typeof data.word === 'string' ? data.word : undefined;
      missed = false;
    } else if (target !== undefined && data.word === target) {
      if (type === 'word.error') missed = true;
      if (type === 'word.completed') {
        if (missed) corrections++;
        target = undefined;
      }
    }
  }
  return corrections;
}

import type { Publication } from './schemas/v1';
import type { LearningEvent, Evaluator } from 'learning-core';
import { answers, spelling, reading, puzzle, recall, gingim } from 'learning-evaluators';
import { replay, report } from 'learning-engine';
import { reading as curriculum } from 'learning-engine/reading';

export type Activity = {
  // ללא הצהרת המשך נשחזר את כל האירועים לפני בדיקת הרצף של ההרחבה.
  continuation?: 'independent' | 'question' | 'assessment';
  accepts: (event: LearningEvent) => boolean;
  consistent?: (events: readonly LearningEvent[]) => boolean;
  summarize: (events: readonly LearningEvent[]) => unknown;
  sensitive?: (event: LearningEvent) => boolean;
  matches?: (content: Publication, event: LearningEvent) => boolean;
};
export type ActivityProvider = (gameId: string, skillId: string) => Activity | undefined;

// המעריכים הוותיקים מקבלים גם שדות נוספים. בכניסה לשרת הרשימה סגורה.
function metrics(evaluator: Evaluator, keys: string[]): Activity {
  return {
    continuation: 'independent',
    accepts: (e) => evaluator.accepts(e) && Object.keys(e.data).every((k) => keys.includes(k)),
    summarize: (events) => evaluator.measure(events)
  };
}
// הספירה זהה בשחזור מן ההתחלה ובהמשך מהניסיון האחרון בכל שאלה.
export function validAttempts(
  events: readonly LearningEvent[],
  prior: readonly LearningEvent[] = []
) {
  const seen = new Map<string, LearningEvent['data']>();
  for (const { data } of prior) seen.set(String(data.question), data);
  for (const { data } of events) {
    const question = String(data.question);
    const previous = seen.get(question);
    if (
      (previous && previous.target !== data.target) ||
      data.attempt !== Number(previous?.attempt ?? 0) + 1
    )
      return false;
    seen.set(question, data);
  }
  return true;
}
const question: Activity = {
  ...metrics(answers, ['question', 'target', 'selected', 'attempt', 'elapsedMs', 'correct']),
  continuation: 'question',
  consistent: validAttempts
};
const activities = new Map<string, Activity>([
  [
    'wordys-game/spelling',
    {
      continuation: 'independent',
      summarize: (events) => spelling.measure(events),
      matches: (content, e) =>
        content.items.some((i) => i.type === 'word' && i.text === e.data.word),
      accepts: (e) =>
        spelling.accepts(e) &&
        (e.type === 'word.edit' ||
          e.type === 'word.filtered' ||
          Object.keys(e.data).every((k) => k === 'word' || k === 'beginner')),
      sensitive: (e) => e.type === 'word.edit'
    }
  ],
  ['passcode-practice/recall', metrics(recall, ['guided'])],
  ['find-letter-game/letter-recognition', question],
  ['lotto-game/pair-matching', question],
  ['sort-cards-game/classification', question],
  ['train-addition-game/addition', question],
  ['read-faster/exposure', metrics(reading, ['word', 'level'])],
  ['jigsaw-puzzle-game/assembly', metrics(puzzle, ['image', 'pieces', 'count'])],
  ['gingim/observations', metrics(gingim, ['game'])],
  [
    'find-letter-game/reading-baseline',
    {
      continuation: 'assessment',
      accepts: (e) => e.type.startsWith('assessment.'),
      consistent: (events) => !!replay(events, curriculum),
      summarize: (events) => {
        const state = replay(events, curriculum);
        return state ? report(state, curriculum) : undefined;
      }
    }
  ]
]);

export const defaultActivities: ActivityProvider = (game, skill) =>
  activities.get(game + '/' + skill);

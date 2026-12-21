import type { Publication } from './schemas/v1';
import type { LearningEvent, Evaluator } from 'learning-core';
import { answers, spelling, reading, puzzle, recall, gingim } from 'learning-evaluators';
import { replay, report } from 'learning-engine';
import { reading as curriculum } from 'learning-engine/reading';

export type Activity = {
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
    accepts: (e) => evaluator.accepts(e) && Object.keys(e.data).every((k) => keys.includes(k)),
    summarize: (events) => evaluator.measure(events)
  };
}
const question: Activity = {
  ...metrics(answers, ['question', 'target', 'selected', 'attempt', 'elapsedMs', 'correct']),
  consistent(events) {
    const seen = new Map<string, { target: string; attempt: number }>();
    for (const { data } of events) {
      const question = String(data.question);
      const previous = seen.get(question);
      if (
        (previous && previous.target !== data.target) ||
        data.attempt !== (previous?.attempt ?? 0) + 1
      )
        return false;
      seen.set(question, { target: String(data.target), attempt: Number(data.attempt) });
    }
    return true;
  }
};
const activities = new Map<string, Activity>([
  [
    'wordys-game/spelling',
    {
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

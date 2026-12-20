import { getActiveProfile, addProfilesListener } from 'learn-booster-kit';
import { createLearningTracker } from 'learning-kit/tracker';
import { assessment } from 'learning-engine';
import { reading } from 'learning-engine/reading';
import { assessmentText as t } from '$lib/services/language';

export const baseline = createLearningTracker({
  gameId: 'find-letter-game',
  skillId: 'reading-baseline',
  learner: getActiveProfile,
  onProfileChange: addProfilesListener,
  evaluator: {
    accepts: (event) => assessment.allows(event),
    metrics: [
      { id: 'tasks', label: t.answers, unit: '' },
      { id: 'help', label: t.helpCount, unit: '' }
    ],
    measure(events) {
      const tasks = events.filter((e) => e.type === 'assessment.response');
      return { tasks: tasks.length, help: tasks.filter((e) => e.data.assisted).length };
    },
    describe(event) {
      if (!assessment.allows(event)) return t.incomplete;
      if (event.type !== 'assessment.response')
        return {
          'assessment.start': t.start,
          'assessment.pause': t.pause,
          'assessment.resume': t.resume,
          'assessment.finish': t.finish
        }[event.type];
      const r = event.data;
      const item = reading.stages
        .find((s) => s.skill === r.skill)
        ?.items.find((i) => i.id === r.item);
      return [
        t.stages[r.skill],
        t.reasons[r.reason],
        t.target + ' ' + item?.options[0],
        r.selected && t.selected + ' ' + r.selected,
        r.choice < 0 ? t.skip : r.correct ? t.correct : t.wrong,
        r.elapsed / 1000 + ' ' + t.seconds,
        r.assisted && t.help,
        r.manual && t.manual,
        r.repeats && t.repeats + ' ' + r.repeats
      ]
        .filter(Boolean)
        .join(' · ');
    }
  }
});

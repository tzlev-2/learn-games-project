import { checkpointV1 } from './v1';

// מבנה הנקודה נשאר בגרסה 1. רק כללי השאלות של משחק האותיות קיבלו גרסה חדשה.
export const letterCheckpointV2 = checkpointV1.merge({
  '+': 'reject',
  activityVersion: '2',
  kind: "'question'",
  info: checkpointV1.get('info').merge({
    '+': 'reject',
    gameId: "'find-letter-game'",
    skillId: "'letter-recognition'"
  })
});

import { type } from 'arktype';
import { id, pin } from '../schemas/v1';

const revision = type('1 <= number.integer <= 2147483647');
export const checkpointV1 = type({
  '+': 'reject',
  schemaVersion: '1',
  workspaceId: id,
  learnerId: id,
  id,
  revision,
  position: revision,
  info: {
    '+': 'reject',
    schemaVersion: '1',
    gameId: id,
    skillId: id,
    'content?': pin
  },
  activityVersion: '1',
  kind: "'independent' | 'question' | 'assessment'",
  'assessment?': 'unknown'
});

// המפתח הפיזי מספק את תחום השאילתה. השורה מצביעה על המקור ואינה מכילה הקלדות.
export const pointerV1 = type({
  '+': 'reject',
  schemaVersion: '1',
  revision,
  sequence: revision,
  eventId: id,
  question: 'string'
});

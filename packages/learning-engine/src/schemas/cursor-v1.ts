import { type } from 'arktype';

// גרסת מסמך ההמשך עצמאית מגרסת אירוע הפתיחה וממזהה התוכנית.
export const cursorV1 = type({
  '+': 'reject',
  schemaVersion: '1',
  curriculum: 'string > 0',
  seed: '0 <= number.integer <= 65535',
  step: 'number.integer >= 0',
  attempts: '0 <= number.integer <= 5',
  passed: '0 <= number.integer <= 2',
  skipped: '0 <= number.integer <= 3',
  paused: 'boolean',
  ended: 'boolean'
});

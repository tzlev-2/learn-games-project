import { connection as previous } from './connection-v3';

// מזהה מקומי בלבד. אין להוסיף אותו ל־Grant או לאצווה שנשלחת למורה.
export const connection = previous.merge({
  '+': 'reject',
  schemaVersion: '4',
  letterProfile: '1 <= string <= 256 | null'
});

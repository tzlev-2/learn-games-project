import { type } from 'arktype';
import { claim } from './connection-v2';

// מונה נפרד לכל משחק מונע חידוש של מפגש ישן אחרי כיבוי והדלקה בלשונית אחרת.
const choice = type({
  '+': 'reject',
  enabled: 'boolean',
  revision: '0 <= number.integer <= 9007199254740991'
});

export const connection = type({
  '+': 'reject',
  schemaVersion: '3',
  grant: claim,
  tracking: {
    '+': 'reject',
    'wordys-game': choice,
    'find-letter-game': choice
  }
});

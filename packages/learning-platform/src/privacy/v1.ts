import { type } from 'arktype';
import { label, time } from '../identity/schemas/v1';
import { id, observation, pin, publication } from '../schemas/v1';

// ארכיון גרסה 1. מטען התצפית בתעבורה הוא מילון פתוח, אך בקובץ יוצאים
// רק שדות הלמידה של הפעילויות הנתמכות. אימות תוכן האירוע עצמו שייך לפעילות.
const learningFields = new Set([
  'word',
  'beginner',
  'source',
  'position',
  'added',
  'removed',
  'errorAt',
  'blocked',
  'question',
  'target',
  'selected',
  'attempt',
  'elapsedMs',
  'correct',
  'boardVersion',
  'board',
  'voice',
  'grid',
  'guided',
  'level',
  'image',
  'pieces',
  'count',
  'game',
  'version',
  'curriculum',
  'seed',
  'step',
  'skill',
  'item',
  'choice',
  'size',
  'reason',
  'elapsed',
  'repeats',
  'assisted',
  'manual'
]);
const event = observation.narrow(({ data }) =>
  Object.keys(data).every((key) => learningFields.has(key))
);
const session = type({
  '+': 'reject',
  id,
  gameId: id,
  skillId: id,
  'content?': pin,
  receivedAt: time,
  events: event.array()
});
const assignment = type({
  '+': 'reject',
  id,
  revision: pin.get('revision'),
  receivedAt: time,
  value: publication.narrow(({ items }) =>
    items.every((item) => !('image' in item) && !('audio' in item))
  )
});

export const learnerExportV1 = type({
  '+': 'reject',
  schemaVersion: '1',
  exportedAt: time,
  nickname: label,
  'group?': label,
  retentionDays: '1 <= number.integer <= 9007199254740991 | null',
  sessions: session.array(),
  assignments: assignment.array(),
  // אוספים שהמורה הסתיר מהתלמיד. השדה חסר כשאין כאלה.
  'hidden?': id.array()
});

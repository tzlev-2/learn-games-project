import { type } from 'arktype';
import {
  ALL_VOWELS,
  LETTERS_ALPHABETICAL,
  makePair,
  isValidLetterVowel
} from 'learn-booster-kit/content/hebrew-letters';
import {
  acceptsEvents,
  defaultActivities,
  learningEvents,
  pin,
  type Observation
} from 'learning-platform';
import { events, summary } from './contracts';

// שמות, צורות מנוקדות ומזהים היסטוריים מגיעים מאותו ספק שמשמש במשחק.
const pairs = LETTERS_ALPHABETICAL.flatMap((letter) =>
  ALL_VOWELS.filter((vowel) => isValidLetterVowel(letter, vowel)).map((vowel) =>
    makePair(letter, vowel)
  )
);
const cards = new Map(pairs.map((pair) => [pair.id, pair]));
export const card = (id: string) => cards.get(id);
const cardId = type('string').narrow((id) => cards.has(id));
const grid = type("'2x3'|'3x3'|'3x4'|'4x4'");
const capacity = { '2x3': 6, '3x3': 9, '3x4': 12, '4x4': 16 };
const count = type('0 <= number.integer <= 2147483647');
const positive = count.atLeast(1);
const time = type('number >= 0').narrow(Number.isFinite);
const group = type({
  '+': 'reject',
  target: cardId,
  contrast: "'sameLetter'|'sameVowel'|'both'|'neither'",
  ambiguous: 'boolean',
  grid,
  size: count.atLeast(2),
  voice: 'boolean',
  questions: positive,
  firstCorrect: count,
  errors: count,
  corrected: count
}).narrow(
  (g) =>
    g.size <= capacity[g.grid] &&
    (g.contrast !== 'both' || g.size >= 3) &&
    g.firstCorrect + g.corrected <= g.questions &&
    g.errors >= g.questions - g.firstCorrect &&
    (g.firstCorrect < g.questions || !g.errors)
);
const confusion = type({
  '+': 'reject',
  target: cardId,
  choice: cardId,
  count: positive
}).narrow((item) => item.target !== item.choice);

const identity = {
  schemaVersion: '1',
  gameId: "'find-letter-game'",
  skillId: "'letter-recognition'",
  'content?': pin
} as const;
export const letterEvents = type({
  '+': 'reject',
  ...identity,
  redacted: 'false',
  events: events.get('events')
});
export const letterSummary = type({
  '+': 'reject',
  ...identity,
  evaluatorVersion: '1',
  updatedAt: summary.get('updatedAt'),
  count: positive,
  metrics: {
    '+': 'reject',
    first: '0 <= number.integer <= 100',
    count: positive,
    median: time
  },
  letters: {
    '+': 'reject',
    schemaVersion: '1',
    legacy: count,
    medianMs: time.or('null'),
    groups: group.array(),
    confusions: confusion.array()
  }
}).narrow(({ letters, metrics, count, content }) => {
  const { groups, legacy, medianMs, confusions } = letters;
  // שאלות עבר עשויות להיות משויכות לאוסף. לוח מועשר לעולם אינו נשלח עם הפניה כזאת.
  if (content && groups.length) return false;
  if ((groups.length === 0) !== (medianMs === null)) return false;
  const misses = new Map<string, number>();
  let questions = legacy;
  let attempts = legacy;
  let first = 0;
  for (const g of groups) {
    questions += g.questions;
    first += g.firstCorrect;
    attempts += g.firstCorrect + g.errors + g.corrected;
    if (!g.ambiguous)
      misses.set(g.target, (misses.get(g.target) ?? 0) + g.questions - g.firstCorrect);
  }
  if (questions !== metrics.count || (legacy ? attempts > count : attempts !== count)) return false;
  // בשאלות עבר אין פירוט לפי לוח, אבל עדיין ידוע טווח הדיוק האפשרי.
  if (
    metrics.first < Math.round((100 * first) / questions) ||
    metrics.first > Math.round((100 * (first + legacy)) / questions)
  )
    return false;
  for (const item of confusions) {
    const remaining = (misses.get(item.target) ?? 0) - item.count;
    if (remaining < 0) return false;
    misses.set(item.target, remaining);
  }
  return [...misses.values()].every((n) => n === 0);
});
export type Group = typeof group.infer;
export interface LetterSession {
  id: string;
  info: typeof letterSummary.infer;
}

const fields = {
  question: 'string',
  target: 'string',
  selected: 'string',
  correct: 'boolean',
  attempt: positive,
  elapsedMs: time
} as const;
const legacy = type({ '+': 'reject', ...fields });
const enriched = type({
  '+': 'reject',
  ...fields,
  boardVersion: '1',
  board: 'string',
  voice: 'boolean',
  grid
});
const options = cardId.array().atLeastLength(2).atMostLength(16);

export interface Choice {
  sequence: number;
  question: number;
  data: typeof legacy.infer;
  board?: { ids: string[]; grid: Group['grid']; voice: boolean };
}

/** סדר הבחירות נקבע במספור המקומי. מזהה חופשי מהעבר אינו מפתח לכרטיס. */
export function choices(session: LetterSession, events: Observation[]): Choice[] | null {
  const { gameId, skillId } = session.info;
  const activity = defaultActivities(gameId, skillId);
  if (
    !activity ||
    events.length !== session.info.count ||
    new Set(events.map((e) => e.id)).size !== events.length
  )
    return null;
  const rows = learningEvents(session.id, events);
  if (!acceptsEvents(activity, rows, session.info.content) || activity.consistent?.(rows) === false)
    return null;

  const numbers = new Map<string, number>();
  const result: Choice[] = [];
  for (const [i, row] of rows.entries()) {
    const { data } = row;
    const sequence = i + 1;
    if (events[i].sequence !== sequence) return null;
    let board: Choice['board'];
    if (enriched.allows(data)) {
      // האימות המשותף כבר בדק את ה־JSON ואת כללי הלוח. כאן נדרשת גם צורת תצוגה לכל מזהה.
      const ids: unknown = JSON.parse(data.board);
      if (!options.allows(ids)) return null;
      board = { ids, grid: data.grid, voice: data.voice };
    } else if (!legacy.allows(data)) return null;
    const question = numbers.get(data.question) ?? numbers.size + 1;
    numbers.set(data.question, question);
    result.push({ sequence, question, data, board });
  }
  return result;
}

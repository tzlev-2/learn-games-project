import { type } from 'arktype';
import {
  ALL_VOWELS,
  LETTERS_ALPHABETICAL,
  makePair,
  isValidLetterVowel
} from 'learn-booster-kit/content/hebrew-letters';
import { defaultActivities, learningEvents, type Observation } from 'learning-platform';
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
  size: positive,
  voice: 'boolean',
  questions: positive,
  firstCorrect: count,
  errors: count,
  corrected: count
}).narrow(
  (g) =>
    g.size <= capacity[g.grid] &&
    (g.size > 1 || (g.contrast === 'neither' && !g.ambiguous && !g.errors)) &&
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
  skillId: "'letter-recognition'"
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
}).narrow(({ letters, metrics, count }) => {
  const { groups, legacy, medianMs, confusions } = letters;
  if ((groups.length === 0) !== (medianMs === null)) return false;
  const misses = new Map<string, number>();
  let questions = legacy;
  let attempts = legacy;
  let first = 0;
  for (const g of groups) {
    questions += g.questions;
    first += g.firstCorrect;
    attempts += g.firstCorrect + g.errors + g.corrected;
    if (!g.ambiguous && g.size > 1)
      misses.set(g.target, (misses.get(g.target) ?? 0) + g.questions - g.firstCorrect);
  }
  if (questions !== metrics.count || (legacy ? attempts > count : attempts !== count)) return false;
  if (!legacy && metrics.first !== Math.round((100 * first) / questions)) return false;
  for (const item of confusions) {
    const remaining = (misses.get(item.target) ?? 0) - item.count;
    if (remaining < 0) return false;
    misses.set(item.target, remaining);
  }
  return true;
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
const options = cardId.array().atLeastLength(1).atMostLength(16);

function readBoard(data: typeof enriched.infer) {
  try {
    const ids: unknown = JSON.parse(data.board);
    if (
      options.allows(ids) &&
      ids.length <= capacity[data.grid] &&
      new Set(ids).size === ids.length &&
      ids.includes(data.target) &&
      ids.includes(data.selected) &&
      data.correct === (data.target === data.selected)
    )
      return ids;
  } catch {
    // תגובה פגומה לא תוצג, גם אם חלק מהכרטיסים תקינים.
  }
  return null;
}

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

  const prior = new Map<string, Choice>();
  const result: Choice[] = [];
  for (const [i, row] of rows.entries()) {
    const { data } = row;
    const sequence = i + 1;
    if (row.type !== 'question.attempt' || events[i].sequence !== sequence) return null;
    let board: Choice['board'];
    if (enriched.allows(data)) {
      const ids = readBoard(data);
      if (!ids) return null;
      board = { ids, grid: data.grid, voice: data.voice };
    } else if (!legacy.allows(data) || !activity.accepts(row)) return null;
    const previous = prior.get(data.question);
    if (
      previous &&
      ((board && previous.data.correct) || JSON.stringify(previous.board) !== JSON.stringify(board))
    )
      return null;
    const choice = { sequence, question: previous?.question ?? prior.size + 1, data, board };
    prior.set(data.question, choice);
    result.push(choice);
  }
  return activity.consistent?.(rows) === false ? null : result;
}

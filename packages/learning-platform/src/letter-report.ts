import { type } from 'arktype';
import { fail, ok, type Result } from './contracts';
import type { Observation } from './schemas/v1';
// קובצי הנתונים טהורים. נקודת הכניסה הגרפית של הספק טוענת גם רכיב Svelte.
import { ALL_LETTERS_DATA } from '../../learn-booster-kit/src/content/providers/hebrew-letters/letters';
import { ALL_VOWELS } from '../../learn-booster-kit/src/content/providers/hebrew-letters/vowels';
import {
  isValidLetterVowel,
  makePair
} from '../../learn-booster-kit/src/content/providers/hebrew-letters/pair';
import { getTtsFilename } from '../../learn-booster-kit/src/content/providers/hebrew-letters/tts-files';
import { PHONETIC_SIMILARITY_PAIRS } from '../../learn-booster-kit/src/content/providers/hebrew-letters/similarity';

export const letterEvaluatorVersion = 1;
const grid = type("'2x3'|'3x3'|'3x4'|'4x4'");
const cards = type('string[]').atLeastLength(1).atMostLength(16);
const audioVowels = new Map([
  ['kamatz', 'patah'],
  ['tzere', 'segol'],
  ['kubutz', 'shuruk'],
  ['shva', 'none']
]);

// גם כתיבים שונים יכולים לחלוק הקלטה, וגם הקלטות נפרדות עשויות לייצג אותו צליל.
const catalogue = new Map(
  ALL_LETTERS_DATA.flatMap((letter) =>
    ALL_VOWELS.filter((vowel) => isValidLetterVowel(letter, vowel)).map((vowel) => {
      const pair = makePair(letter, vowel);
      const consonant = letter.legacyCardId;
      const mark = vowel.code;
      return [
        pair.id,
        {
          consonant,
          mark,
          // פרט לפתח, הספק מייצר הקראה מאותו בסיס גם לשי"ן ימנית ושמאלית.
          spokenBase: mark === 'patah' ? undefined : (letter.speakChar ?? letter.char),
          sound: audioVowels.get(mark) ?? mark,
          audio: getTtsFilename(pair.speak) ?? pair.speak
        }
      ] as const;
    })
  )
);
const equivalents = PHONETIC_SIMILARITY_PAIRS.filter((p) => p.strength === 'strong');

type Contrast = 'sameLetter' | 'sameVowel' | 'both' | 'neither';
interface LetterGroup {
  target: string;
  contrast: Contrast;
  ambiguous: boolean;
  grid: typeof grid.infer;
  size: number;
  voice: boolean;
  questions: number;
  firstCorrect: number;
  errors: number;
  corrected: number;
}

interface Confusion {
  target: string;
  choice: string;
  count: number;
}

export interface LetterSummary {
  schemaVersion: 1;
  legacy: number;
  medianMs: number | null;
  groups: LetterGroup[];
  confusions: Confusion[];
}

function conditions(data: Observation['data']) {
  if (
    typeof data.target !== 'string' ||
    typeof data.board !== 'string' ||
    !grid.allows(data.grid) ||
    typeof data.voice !== 'boolean'
  )
    return;
  const target = catalogue.get(data.target);
  if (!target) return;
  let board: unknown;
  try {
    board = JSON.parse(data.board);
  } catch {
    return;
  }
  if (!cards.allows(board) || !board.includes(data.target)) return;
  let sameLetter = false;
  let sameVowel = false;
  let ambiguous = false;
  for (const id of board) {
    if (id === data.target) continue;
    const other = catalogue.get(id);
    if (!other) return;
    const a = target.consonant;
    const b = other.consonant;
    sameLetter ||= a === b;
    sameVowel ||= target.mark === other.mark;
    const alike =
      a === b ||
      (target.spokenBase !== undefined && target.spokenBase === other.spokenBase) ||
      equivalents.some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
    ambiguous ||= target.audio === other.audio || (alike && target.sound === other.sound);
  }
  const contrast: Contrast = sameLetter
    ? sameVowel
      ? 'both'
      : 'sameLetter'
    : sameVowel
      ? 'sameVowel'
      : 'neither';
  return {
    target: data.target,
    contrast,
    ambiguous,
    grid: data.grid,
    size: board.length,
    voice: data.voice
  };
}

/** הסיכום נבנה מרצף שאומת בשחזור. רק הבחירה הראשונה משפיעה על הדיוק ועל זוגות הבלבול. */
export function letterSummary(events: readonly Observation[]): Result<LetterSummary> {
  const groups = new Map<string, LetterGroup>();
  const confusions = new Map<string, Confusion>();
  const pending = new Map<string, LetterGroup>();
  const times: number[] = [];
  let legacy = 0;
  for (const { data } of events) {
    if (data.boardVersion === undefined) {
      if (data.attempt === 1) legacy++;
      continue;
    }
    if (data.boardVersion !== 1 || typeof data.question !== 'string') return fail('corrupt');
    const question = data.question;
    if (data.attempt === 1) {
      const context = conditions(data);
      if (!context || typeof data.elapsedMs !== 'number' || typeof data.selected !== 'string')
        return fail('corrupt');
      const key = JSON.stringify(context);
      const group = groups.get(key) ?? {
        ...context,
        questions: 0,
        firstCorrect: 0,
        errors: 0,
        corrected: 0
      };
      groups.set(key, group);
      group.questions++;
      times.push(data.elapsedMs);
      if (data.correct) {
        group.firstCorrect++;
        continue;
      }
      pending.set(question, group);
      if (!group.ambiguous) {
        const choice = data.selected;
        const pair = group.target + '/' + choice;
        const count = (confusions.get(pair)?.count ?? 0) + 1;
        confusions.set(pair, { target: group.target, choice, count });
      }
    }
    const group = pending.get(question);
    if (!group) return fail('corrupt');
    if (data.correct) {
      group.corrected++;
      pending.delete(question);
    } else group.errors++;
  }
  times.sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  const medianMs = times.length
    ? times[Math.floor((times.length - 1) / 2)] / 2 + times[middle] / 2
    : null;
  // סדר קבוע לפי מפתח הקבוצה מונע העברה של סדר הבחירות דרך סדר השורות.
  return ok({
    schemaVersion: 1,
    legacy,
    medianMs,
    groups: [...groups.keys()].sort().map((key) => groups.get(key)!),
    confusions: [...confusions.keys()].sort().map((key) => confusions.get(key)!)
  });
}

import {
  ALL_VOWELS,
  LETTERS_ALPHABETICAL,
  makePair
} from 'learn-booster-kit/content/hebrew-letters';
import { card, type Group, type LetterSession } from './letter-contracts';

export const smallSample = 5;
export type Focus = 'all' | 'vowel' | 'letter' | 'unique';

export function included(g: Group, focus: Focus = 'all') {
  if (g.ambiguous || g.size < 2) return false;
  if (focus === 'unique') return g.contrast === 'sameVowel' || g.contrast === 'neither';
  return (
    focus === 'all' ||
    g.contrast === 'both' ||
    g.contrast === (focus === 'vowel' ? 'sameLetter' : 'sameVowel')
  );
}

/** מונים שאלות, לא ניסיונות חוזרים או ממוצע של אחוזים. */
export function letterScore(groups: Group[], focus: Focus = 'all') {
  let questions = 0,
    firstCorrect = 0,
    errors = 0,
    corrected = 0;
  let ambiguous = 0,
    single = 0;
  for (const g of groups) {
    if (g.ambiguous) ambiguous += g.questions;
    else if (g.size === 1) single += g.questions;
    if (!included(g, focus)) continue;
    questions += g.questions;
    firstCorrect += g.firstCorrect;
    errors += g.errors;
    corrected += g.corrected;
  }
  return {
    questions,
    firstCorrect,
    errors,
    corrected,
    ambiguous,
    single,
    percent: questions ? Math.round((100 * firstCorrect) / questions) : null,
    small: questions > 0 && questions < smallSample
  };
}
export type LetterScore = ReturnType<typeof letterScore>;

/** מציגים את הצירים שתורגלו. עמודת עיצור בודד נשארת גלויה גם אם טרם תורגלה. */
export function matrix(groups: Group[], focus: Focus) {
  const targets = new Map<string, Group[]>();
  const consonants = new Set<string>();
  const marks = new Set<string>(['none']);
  for (const group of groups) {
    const pair = card(group.target);
    if (!pair) continue;
    consonants.add(pair.letter.id);
    marks.add(pair.vowel.code);
    const matches = targets.get(pair.id) ?? [];
    matches.push(group);
    targets.set(pair.id, matches);
  }
  const vowels = ALL_VOWELS.filter((v) => marks.has(v.code));
  const rows = LETTERS_ALPHABETICAL.filter((letter) => consonants.has(letter.id)).map((letter) => ({
    letter,
    cells: vowels.map((vowel) => {
      const pair = makePair(letter, vowel);
      const matches = targets.get(pair.id);
      return { pair, score: matches && letterScore(matches, focus) };
    })
  }));
  return { vowels, rows };
}

/** כיוון הבלבול נשמר גם כשהזוג מופיע פעם אחת בכל מפגש. */
export function repeatedChoices(sessions: LetterSession[]) {
  const pairs = new Map<string, { target: string; choice: string; count: number }>();
  for (const { info } of sessions) {
    for (const item of info.letters.confusions) {
      const key = JSON.stringify([item.target, item.choice]);
      const previous = pairs.get(key);
      if (previous) previous.count += item.count;
      else pairs.set(key, { ...item });
    }
  }
  return [...pairs.values()].filter((item) => item.count >= 2).sort((a, b) => b.count - a.count);
}

interface Series {
  condition: Group;
  points: { session: number; updatedAt: number; score: LetterScore }[];
}

/** השוואה רק בתוך אותו יעד ואותם תנאים מדווחים, בסדר סנכרון. */
export function comparableSeries(sessions: LetterSession[]) {
  const series = new Map<string, Series>();
  const ordered = [...sessions].reverse().sort((a, b) => a.info.updatedAt - b.info.updatedAt);
  for (const [index, { info }] of ordered.entries()) {
    const buckets = new Map<string, Group[]>();
    for (const g of info.letters.groups) {
      if (!included(g)) continue;
      const key = JSON.stringify([g.target, g.contrast, g.grid, g.size, g.voice]);
      const bucket = buckets.get(key) ?? [];
      bucket.push(g);
      buckets.set(key, bucket);
    }
    for (const [key, groups] of buckets) {
      const line = series.get(key) ?? { condition: groups[0], points: [] };
      line.points.push({
        session: index + 1,
        updatedAt: info.updatedAt,
        score: letterScore(groups)
      });
      series.set(key, line);
    }
  }
  return [...series.values()]
    .filter((line) => line.points.length > 1)
    .sort((a, b) => b.points.length - a.points.length);
}

/** שינוי בנקודות אחוז בין שני הסנכרונים האחרונים בתנאים שנבחרו. */
export function change(points: Series['points']) {
  const last = points.at(-1),
    previous = points.at(-2);
  if (
    !last ||
    !previous ||
    previous.updatedAt === last.updatedAt ||
    last.score.small ||
    previous.score.small ||
    last.score.percent === null ||
    previous.score.percent === null
  )
    return null;
  return last.score.percent - previous.score.percent;
}

import { expect, test } from 'bun:test';
import { letterSummary, type Observation } from 'learning-platform';

function choice(
  board: string[],
  selected = board[0],
  question = 'q',
  attempt = 1,
  elapsedMs = 100
): Observation {
  return {
    id: question + '-' + attempt,
    type: 'question.attempt',
    at: 100,
    sequence: attempt,
    data: {
      target: board[0],
      selected,
      question,
      attempt,
      elapsedMs,
      correct: selected === board[0],
      boardVersion: 1,
      board: JSON.stringify(board),
      grid: '2x3',
      voice: true
    }
  };
}

function summary(observations: Observation[]) {
  const result = letterSummary(observations.map((row, i) => ({ ...row, sequence: i + 1 })));
  if (!result.ok) throw Error(result.reason);
  return result.value;
}

test('הרכב החלופות נקבע ביחס ליעד ולא לפי הקשר בין שני מסיחים', () => {
  for (const [options, contrast] of [
    [['b__hirik', 'g__none'], 'sameLetter'],
    [['ga', 'g__none'], 'sameVowel'],
    [['ba', 'g__none'], 'both'],
    [['g__hirik', 'g__none'], 'neither']
  ] as const) {
    const target = contrast === 'both' ? 'b__none' : 'ba';
    expect(summary([choice([target, ...options])]).groups).toEqual([
      {
        target,
        contrast,
        ambiguous: false,
        grid: '2x3',
        size: 3,
        voice: true,
        questions: 1,
        firstCorrect: 1,
        errors: 0,
        corrected: 0
      }
    ]);
  }
});

test('פתח היסטורי, ניקודים שווי צליל והקלטה משותפת מסומנים כעמומים', () => {
  for (const [a, b] of [
    ['ba', 'b__kamatz'],
    ['b__tzere', 'b__segol'],
    ['b__shuruk', 'b__kubutz'],
    ['b__shva', 'b__none'],
    ['ka', 'q__kamatz'],
    ['cha_rafe', 'cha'],
    ['v_rafe__holam', 'v__holam'],
    ['sh__hirik', 'sin__hirik'],
    ['sh__tzere', 'sin__segol'],
    ['sa_sin', 'sa'],
    ['tav__hirik', 't__hirik'],
    ['aa__shva', 'a__none']
  ]) {
    const report = summary([choice([a, b, 'ga'], b)]);
    expect(report.groups[0]).toMatchObject({ ambiguous: true, firstCorrect: 0, errors: 1 });
    expect(report.confusions).toEqual([]);
  }
  expect(summary([choice(['za', 'sa', 'sa_sin'])]).groups[0].ambiguous).toBe(false);
  expect(summary([choice(['sha', 'sa_sin'])]).groups[0].ambiguous).toBe(false);
});

test('סופרים שאלות, טעויות ותיקונים בנפרד גם כשניסיונות של שאלות שונות משולבים', () => {
  const board = ['ba', 'ga', 'b__hirik'];
  const rows = [
    choice(board, 'ga', 'a', 1, 900),
    choice(board, 'ga', 'b', 1, 400),
    choice(board, 'b__hirik', 'a', 2, 4100),
    choice(board, 'ba', 'c', 1, 1500),
    choice(board, 'ba', 'a', 3, 5200),
    choice(board, 'ba', 'd', 1, 0)
  ];
  const copy = structuredClone(rows);
  const report = summary(rows);
  expect(report).toEqual({
    schemaVersion: 1,
    legacy: 0,
    medianMs: 650,
    groups: [
      {
        target: 'ba',
        contrast: 'both',
        ambiguous: false,
        grid: '2x3',
        size: 3,
        voice: true,
        questions: 4,
        firstCorrect: 2,
        errors: 3,
        corrected: 1
      }
    ],
    confusions: [{ target: 'ba', choice: 'ga', count: 2 }]
  });
  expect(rows).toEqual(copy);
});

test('שינוי הקראה, מספר אפשרויות או גודל רשת מפריד קבוצות. סדר השאלות לא נחשף', () => {
  const rows = Array.from({ length: 4 }, (_, n) => choice(['ba', 'ga'], 'ba', 'q' + n));
  rows[1].data.voice = false;
  rows[2].data.grid = '4x4';
  rows[3].data.board = JSON.stringify(['ba', 'ga', 'da']);
  const report = summary(rows);
  expect(report.groups).toHaveLength(4);
  expect(summary(rows.toReversed())).toEqual(report);
});

test('היסטוריה ללא לוח לא הופכת לתצפית על הרכב אפשרויות או לזמן תגובה מועשר', () => {
  const legacy = (attempt: number) => ({
    ...choice(['ba']),
    data: {
      question: 'old',
      target: 'opaque',
      selected: 'other',
      attempt,
      elapsedMs: 20,
      correct: false
    }
  });
  expect(summary([legacy(1), legacy(2)])).toEqual({
    schemaVersion: 1,
    legacy: 1,
    medianMs: null,
    groups: [],
    confusions: []
  });
  expect(summary([legacy(1), choice(['ba', 'ga'])])).toMatchObject({ legacy: 1, medianMs: 100 });
});

test('שגיאת פענוח לוח אינה מייצרת סיכום חלקי', () => {
  const first = choice(['ba', 'ga']);
  const other = choice(['ga', 'ba'], 'ga', 'other');
  for (const board of ['[', '["ga"]', '["ba","da"]', '["ga","unknown"]']) {
    expect(letterSummary([first, { ...other, data: { ...other.data, board } }])).toEqual({
      ok: false,
      reason: 'corrupt'
    });
  }
});

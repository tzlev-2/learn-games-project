import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Observation } from 'learning-platform';
import { createClient } from './api';
import type { Learner } from './contracts';
import { card, choices, letterSummary, type Group, type LetterSession } from './letter-contracts';
import { change, comparableSeries, matrix, letterScore, repeatedChoices } from './letter-report';
import { letterTimeline, report, totals } from './reports';

const group: Group = {
  target: 'ba',
  contrast: 'sameLetter',
  ambiguous: false,
  grid: '2x3',
  size: 3,
  voice: true,
  questions: 5,
  firstCorrect: 4,
  errors: 2,
  corrected: 1
};
const confusion = { target: 'ba', choice: 'b__hirik', count: 1 };
function meeting(updatedAt: number, groups: Group[] = [group]): LetterSession {
  return {
    id: 's' + updatedAt,
    info: {
      schemaVersion: 1,
      gameId: 'find-letter-game',
      skillId: 'letter-recognition',
      count: 7,
      evaluatorVersion: 1,
      updatedAt,
      metrics: { first: 80, median: 1, count: 5 },
      letters: { schemaVersion: 1, medianMs: 1000, legacy: 0, groups, confusions: [confusion] }
    }
  };
}
const viewer: Learner = {
  id: 'sample',
  nickname: 'sample',
  group: null,
  permissions: ['learning.summary.read']
};
const teacher: Learner = {
  ...viewer,
  permissions: [...viewer.permissions, 'learning.events.read']
};
const ok = (value: unknown) => Response.json({ ok: true, value });
const session = meeting(200);
const { info } = session;
const { letters } = info;

describe('חוזה סיכום אותיות', () => {
  it('מקבל מזהה פתח היסטורי ועיצור ללא ניקוד, גם בלי נתוני לוח ישנים', () => {
    expect(card('ba')?.vowel.code).toBe('patah');
    expect(card('b__none')?.vowel.code).toBe('none');
    expect(letterSummary.allows(info)).toBe(true);
    expect(
      letterSummary.allows({
        ...info,
        letters: { ...letters, legacy: 5, groups: [], confusions: [], medianMs: null }
      })
    ).toBe(true);
  });

  it('דוחה גרסה עתידית, רשומת ניסיון, שיוך לאוסף וספירות סותרות', () => {
    for (const patch of [
      { schemaVersion: 2 },
      { evaluatorVersion: 2 },
      { evaluatorVersion: undefined },
      { events: [] },
      { content: { id: 'words', revision: 1 } },
      { metrics: { started: 1 } },
      { metrics: { ...info.metrics, count: 4 } },
      { metrics: { ...info.metrics, first: 12 } },
      { count: 6 },
      { letters: undefined },
      ...[
        { schemaVersion: 2 },
        { legacy: -1 },
        { medianMs: null },
        { events: [] },
        { confusions: [] },
        { confusions: [{ ...confusion, choice: 'bad' }] },
        { confusions: [{ ...confusion, count: 2 }] },
        { confusions: [{ ...confusion, choice: group.target }] }
      ].map((patch) => ({ letters: { ...letters, ...patch } }))
    ])
      expect(letterSummary.allows({ ...info, ...patch })).toBe(false);
  });

  it('דוחה מאפייני לוח לא חוקיים ומונה בלתי אפשרי', () => {
    for (const patch of [
      { target: 'b__patah' },
      { contrast: 'all' },
      { size: 7 },
      { size: 1, contrast: 'neither', firstCorrect: 5, errors: 0, corrected: 0 },
      { grid: '3x2' },
      { voice: 1 },
      { questions: 1.5 },
      { ambiguous: 'false' },
      { errors: -1 },
      { firstCorrect: 6 },
      { corrected: 2 },
      { board: '[]' },
      { contrast: 'both', size: 2 }
    ])
      expect(
        letterSummary.allows({ ...info, letters: { ...letters, groups: [{ ...group, ...patch }] } })
      ).toBe(false);
  });
});

describe('התאמת הראיות לתנאי הבחירה', () => {
  const groups: Group[] = [
    group,
    { ...group, target: 'ga', contrast: 'sameVowel', questions: 2, firstCorrect: 1 },
    { ...group, target: 'b__none', contrast: 'both' },
    { ...group, target: 'g__hirik', contrast: 'neither' },
    { ...group, target: 'b__kamatz', ambiguous: true },
    {
      ...group,
      target: 'ga',
      contrast: 'neither',
      size: 1,
      firstCorrect: 5,
      errors: 0,
      corrected: 0
    }
  ];
  it('מחשב לפי מספר שאלות ומפריד בין דרישות עיצור וניקוד בלי לספור לוח עמום או יחיד', () => {
    expect(letterScore(groups)).toEqual({
      questions: 17,
      firstCorrect: 13,
      errors: 8,
      corrected: 4,
      percent: 76,
      ambiguous: 5,
      small: false
    });
    expect(letterScore(groups, 'unique')).toMatchObject({
      questions: 7,
      firstCorrect: 5,
      percent: 71
    });
    expect(letterScore(groups, 'vowel')).toMatchObject({
      questions: 10,
      firstCorrect: 8,
      percent: 80
    });
    expect(letterScore(groups, 'letter')).toMatchObject({
      questions: 7,
      firstCorrect: 5,
      percent: 71
    });
    expect(letterScore([groups[1]])).toMatchObject({ small: true });
    expect(letterScore(groups.slice(4))).toMatchObject({
      questions: 0,
      percent: null,
      small: false
    });
  });
  it('מבדיל אפס הצלחות, אין נתונים ולוח מחוץ למדד במפה', () => {
    const { rows, vowels } = matrix(
      [{ ...group, firstCorrect: 0, errors: 6 }, ...groups.slice(3)],
      'all'
    );
    expect(vowels.map((v) => v.code)).toEqual(['patah', 'kamatz', 'hirik', 'none']);
    expect(rows[0].cells.map((c) => c.score?.percent)).toEqual([0, null, undefined, undefined]);
    expect(rows[1].cells[0].score?.questions).toBe(0);
    expect(matrix(groups, 'letter').rows[0].cells[0].score?.questions).toBe(0);
  });
  it('מצרף בלבול כיווני בין מפגשים בלי לשנות את המקור', () => {
    const reverse = meeting(500);
    reverse.info.letters.confusions = [
      { target: confusion.choice, choice: confusion.target, count: 1 }
    ];
    expect(repeatedChoices([session, reverse])).toEqual([]);
    expect(repeatedChoices([session, meeting(300), reverse])).toEqual([{ ...confusion, count: 2 }]);
    expect(confusion.count).toBe(1);
  });
  it('משווה רק יעד, ניגוד, מספר כרטיסים, רשת והקראה זהים לפי זמן הסנכרון', () => {
    const other = meeting(300, [
      { ...group, voice: false },
      { ...group, size: 4 },
      { ...group, grid: '3x4' },
      { ...group, contrast: 'sameVowel' },
      { ...group, target: 'ga' },
      { ...group, ambiguous: true }
    ]);
    expect(comparableSeries([session, other])).toEqual([]);
    const lines = comparableSeries([other, session, meeting(100, [{ ...group, firstCorrect: 2 }])]);
    expect(lines).toHaveLength(1);
    expect(lines[0].points.map((p) => p.session)).toEqual([1, 2]);
    expect(change(lines[0].points)).toBe(40);
    expect(change(comparableSeries([session, meeting(200)])[0].points)).toBeNull();
    expect(
      change(
        comparableSeries([
          session,
          meeting(400, [groups[1], { ...group, questions: 3, firstCorrect: 2 }])
        ])[0].points
      )
    ).toBeNull();
  });
});

const attempts = ['b__hirik', 'ga', 'ba'].map(
  (selected, i): Observation => ({
    type: 'question.attempt',
    sequence: i + 1,
    id: 'e' + i,
    at: 3 - i,
    data: {
      question: 'q1',
      target: 'ba',
      selected,
      correct: selected === 'ba',
      attempt: i + 1,
      elapsedMs: 900 + i,
      boardVersion: 1,
      board: '["ga","ba","b__hirik"]',
      voice: true,
      grid: '2x3'
    }
  })
);
const short = { ...session, info: { ...info, count: 3 } };
const details = {
  schemaVersion: 1,
  gameId: info.gameId,
  skillId: info.skillId,
  events: attempts,
  redacted: false
};

afterEach(() => vi.unstubAllGlobals());
describe('הפרדת משחקים והרשאות', () => {
  it('מדפדף עד המפגש האחרון ומפריד את המילים, גם עם מפגש הערכת קריאה', async () => {
    const words = {
      schemaVersion: 1,
      gameId: 'wordys-game',
      skillId: 'spelling',
      count: 3,
      updatedAt: 100,
      metrics: { started: 1, completed: 1, errors: 1, hints: 0 },
      content: { id: 'words', revision: 2 }
    };
    const fetch = vi.fn(async (path: string) => {
      if (path === 'root/sessions')
        return ok(Array.from({ length: 100 }, (_, i) => ({ id: 's' + i, revision: 1 })));
      if (path === 'root/sessions?after=s99') return ok([{ id: 'last', revision: 1 }]);
      if (path === 'root/sessions/last/summary') return ok(info);
      if (path === 'root/sessions/s0/summary') return ok(words);
      return ok({ ...info, skillId: 'reading-baseline', letters: undefined });
    });
    vi.stubGlobal('fetch', fetch);
    const api = createClient(vi.fn());
    const rows = await report(api, 'root', viewer);
    expect(rows.ok && rows.value.map((row) => row.id)).toEqual(['last', 's0']);
    expect(rows.ok && totals(rows.value)).toEqual(words.metrics);
    expect(await letterTimeline(api, 'root', viewer, short)).toEqual({
      ok: false,
      reason: 'denied'
    });
    expect(await report(api, 'root', { ...viewer, permissions: ['learning.events.read'] })).toEqual(
      { ok: false, reason: 'denied' }
    );
    expect(fetch).toHaveBeenCalledTimes(103);
  });
  it('בודק את חוזה הסיכום לפני מסירה למסך', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(ok([{ id: 's', revision: 1 }]))
        .mockResolvedValueOnce(ok({ ...info, evaluatorVersion: 3 }))
    );
    expect(await report(createClient(vi.fn()), 'root', viewer)).toEqual({
      ok: false,
      reason: 'invalidResponse'
    });
  });
  it('מציג ניסיונות לפי רצף, גם ללא הרשאת הקלדה, ודוחה ערבוב זרמים', async () => {
    const api = createClient(vi.fn());
    vi.stubGlobal('fetch', async () => ok(details));
    const result = await letterTimeline(api, 'root', teacher, short);
    expect(result.ok && result.value.map((row) => row.data.selected)).toEqual([
      'b__hirik',
      'ga',
      'ba'
    ]);
    expect(result.ok && result.value[0].board?.ids).toEqual(['ga', 'ba', 'b__hirik']);
    for (const patch of [
      { gameId: 'wordys-game' },
      { skillId: 'reading-baseline' },
      { redacted: true },
      { content: { id: 'test', revision: 1 } },
      { events: attempts.slice(1) }
    ]) {
      vi.stubGlobal('fetch', async () => ok({ ...details, ...patch }));
      expect(await letterTimeline(api, 'root', teacher, short)).toEqual({
        ok: false,
        reason: 'invalidResponse'
      });
    }
  });
  it('שומר מזהים היסטוריים חופשיים בלי לפענח אותם ככרטיסים', () => {
    const data = {
      question: 'q',
      target: 'ba',
      selected: 'free label',
      correct: false,
      attempt: 1,
      elapsedMs: 0
    };
    expect(
      choices({ ...session, info: { ...info, count: 1 } }, [{ ...attempts[0], data }])?.[0].board
    ).toBeUndefined();
  });
  it('מציג שאלות עבר עם שיוך היסטורי לאוסף, רק כשהשיוך בפירוט תואם לסיכום', async () => {
    const content = { id: 'legacy', revision: 1 };
    const old = {
      ...info,
      content,
      count: 1,
      metrics: { first: 0, count: 1, median: 1 },
      letters: { ...letters, medianMs: null, legacy: 1, groups: [], confusions: [] }
    };
    const row = {
      ...attempts[0],
      data: {
        question: 'q1',
        target: 'past',
        selected: 'label',
        correct: false,
        elapsedMs: 1000,
        attempt: 1
      }
    };
    expect(letterSummary.allows(old)).toBe(true);
    const api = createClient(vi.fn());
    for (const revision of [1, 2]) {
      vi.stubGlobal('fetch', async () =>
        ok({
          ...details,
          content: { ...content, revision },
          events: [row]
        })
      );
      const read = await letterTimeline(api, 'root', teacher, { id: 'old', info: old });
      expect(read.ok).toBe(revision === 1);
      if (read.ok) expect(read.value[0].board).toBeUndefined();
    }
  });
  it('מחיל את סף שני הכרטיסים והקידוד האחיד של חוזה המכשיר גם בפירוט', () => {
    for (const board of ['["ba"]', '["ba", "ga"]']) {
      const row = {
        ...attempts[0],
        data: { ...attempts[0].data, board, selected: 'ba', correct: true }
      };
      expect(choices({ ...session, info: { ...info, count: 1 } }, [row])).toBeNull();
    }
  });
  it('דוחה פער, כפילות, שינוי תנאים, כרטיס זר ונכונות לא עקבית', () => {
    const second = attempts[1];
    const changes: Observation['data'][] = [
      { board: '?' },
      { boardVersion: 2 },
      { board: '["ba","ga","ga"]' },
      { board: '["ba","ga","bad"]' },
      { board: '["ga","b__hirik","ba"]' },
      { grid: '4x4' },
      { voice: false },
      { selected: 'da' },
      { correct: true },
      { attempt: 1 },
      { question: 'other' }
    ];
    for (const patch of [
      { sequence: 3 },
      { id: 'e0' },
      { type: 'word.started' },
      ...changes.map((p) => ({ data: { ...second.data, ...p } }))
    ])
      expect(choices(short, [attempts[0], { ...second, ...patch }, attempts[2]])).toBeNull();
  });
});

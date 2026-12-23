import assert from 'node:assert/strict';
import type { Browser, Route } from 'playwright';
import { lang, letters as t, messages } from '../src/lib/language';
import type { LetterSession, Group } from '../src/lib/letter-contracts';

const identity = {
  schemaVersion: 1,
  gameId: 'find-letter-game',
  skillId: 'letter-recognition'
} as const;
const target: Group = {
  target: 'ba',
  grid: '2x3',
  size: 3,
  voice: true,
  contrast: 'sameLetter',
  ambiguous: false,
  questions: 5,
  firstCorrect: 4,
  errors: 1,
  corrected: 1
};
const confusion = { target: 'ba', choice: 'b__hirik', count: 1 };
const current: LetterSession['info'] = {
  ...identity,
  evaluatorVersion: 1,
  updatedAt: Date.UTC(2026, 11, 15, 12),
  count: 11,
  metrics: { first: 80, count: 10, median: 1.2 },
  letters: {
    schemaVersion: 1,
    legacy: 1,
    medianMs: 1200,
    confusions: [confusion],
    groups: [
      target,
      {
        ...target,
        target: 'g__none',
        contrast: 'sameVowel',
        voice: false,
        questions: 2,
        firstCorrect: 2,
        errors: 0,
        corrected: 0
      },
      {
        ...target,
        target: 'd__kamatz',
        size: 2,
        ambiguous: true,
        questions: 1,
        firstCorrect: 0,
        corrected: 0
      },
      {
        ...target,
        target: 'ga',
        size: 2,
        contrast: 'neither',
        questions: 1,
        firstCorrect: 1,
        errors: 0,
        corrected: 0
      }
    ]
  }
};
const previous: LetterSession['info'] = {
  ...identity,
  evaluatorVersion: 1,
  updatedAt: Date.UTC(2026, 11, 14, 12),
  count: 7,
  metrics: { first: 60, count: 5, median: 1.1 },
  letters: {
    schemaVersion: 1,
    legacy: 0,
    medianMs: 1100,
    groups: [{ ...target, firstCorrect: 3, errors: 2, corrected: 2 }],
    confusions: [confusion, { ...confusion, choice: 'b__holam' }]
  }
};
const targets = [
  'ba',
  ...['kamatz', 'hirik', 'segol', 'tzere', 'holam', 'shuruk', 'kubutz', 'shva', 'none'].map(
    (code) => 'b__' + code
  )
];
const wide: LetterSession['info'] = {
  ...identity,
  evaluatorVersion: 1,
  updatedAt: current.updatedAt,
  count: targets.length,
  metrics: { first: 100, count: targets.length, median: 1.2 },
  letters: {
    schemaVersion: 1,
    legacy: 0,
    medianMs: 1200,
    confusions: [],
    groups: targets.map((id) => ({
      ...target,
      target: id,
      contrast: 'sameVowel',
      questions: 1,
      firstCorrect: 1,
      errors: 0,
      corrected: 0
    }))
  }
};
const words = {
  schemaVersion: 1,
  gameId: 'wordys-game',
  skillId: 'spelling',
  count: 1,
  updatedAt: 1,
  correctedWords: 0,
  metrics: { started: 1, completed: 0, hints: 0, errors: 0 }
};
function choice(question: number, target: string, selected: string, board?: string[], attempt = 1) {
  return {
    question: 'q' + question,
    target,
    selected,
    attempt,
    correct: target === selected,
    elapsedMs: 1200,
    ...(board && {
      boardVersion: 1,
      board: JSON.stringify(board),
      grid: '2x3',
      voice: question < 6 || question > 7
    })
  };
}
const board = ['b__hirik', 'ba', 'b__holam'];
const data = [
  choice(1, 'ba', 'b__hirik', board),
  choice(1, 'ba', 'ba', board, 2),
  ...[2, 3, 4, 5].map((q) => choice(q, 'ba', 'ba', board)),
  ...[6, 7].map((q) => choice(q, 'g__none', 'g__none', ['b__none', 'g__none', 'd__none'])),
  choice(8, 'd__kamatz', 'da', ['da', 'd__kamatz']),
  choice(9, 'ga', 'ga', ['ga', 'b__hirik']),
  choice(10, 'old-label', 'old-label')
];
const events = data.map((data, i) => ({
  id: 'ev' + i,
  sequence: i + 1,
  at: 1000 + i,
  type: 'question.attempt',
  data
}));

/** שני משחקים באותו כרטיס תלמיד. כל מקור הרשת סינתטי. */
export async function testLetterReports(browser: Browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  page.setDefaultTimeout(7500);
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const origin = 'http://127.0.0.1:39102';
  const base = '/v1/workspaces/example/learners';
  const visits: string[] = [];
  let failed = false;
  let denied = false;
  let delayEvents = false;
  let releaseEvents: () => void;
  const delayed = new Promise<void>((resolve) => (releaseEvents = resolve));
  async function intercept(route: Route) {
    const url = new URL(route.request().url());
    const path = url.pathname;
    assert.equal(url.origin, origin);
    assert.equal(route.request().method(), 'GET');
    if (path === '/' || path.startsWith('/_app/') || path === '/mark.svg')
      return route.fulfill({ path: 'build' + (path === '/' ? '/index.html' : path) });
    const ok = (value: unknown) => route.fulfill({ json: { ok: true, value } });
    visits.push(path);
    if (path === '/v1/me')
      return ok({
        subject: 'teacher',
        email: 'teacher@example.test',
        workspaces: [{ id: 'example', name: 'example', kind: 'personal', owner: false }]
      });
    if (path === base)
      return ok([
        {
          id: 'both',
          nickname: 'אור',
          group: null,
          permissions: ['learning.summary.read', 'learning.events.read']
        },
        { id: 'shared', nickname: 'שחר', group: null, permissions: ['learning.summary.read'] },
        { id: 'wide', nickname: 'גל', group: null, permissions: ['learning.summary.read'] },
        { id: 'empty', nickname: 'הדר', group: null, permissions: ['learning.summary.read'] }
      ]);
    if (path === base + '/wide/sessions')
      return ok(Array.from({ length: 11 }, (_, i) => ({ id: String(i), revision: 1 })));
    if (path.startsWith(base + '/wide/sessions/') && path.endsWith('/summary'))
      return ok({ ...wide, updatedAt: wide.updatedAt + Number(path.split('/').at(-2)) * 3600000 });
    if (path === base + '/empty/sessions') return ok([]);
    if (path === base + '/shared/sessions') return ok([{ id: 'previous', revision: 1 }]);
    if (path === base + '/shared/sessions/previous/summary') return ok(previous);
    if (path === base + '/both/sessions')
      return ok(['previous', 'words', 'current'].map((id) => ({ id, revision: 1 })));
    if (path === base + '/both/sessions/previous/summary') return ok(previous);
    if (path === base + '/both/sessions/words/summary') return ok(words);
    if (path === base + '/both/sessions/current/summary')
      return ok(failed ? { ...current, evaluatorVersion: 99 } : current);
    if (path === base + '/both/sessions/current/events') {
      if (delayEvents) await delayed;
      return denied ? route.fulfill({ status: 403 }) : ok({ ...identity, redacted: false, events });
    }
    assert.fail('Unexpected request');
  }
  await page.route('**/*', (route) =>
    intercept(route).catch((err) => {
      errors.push(String(err));
      return route.abort();
    })
  );
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const shown = (name: string) => page.getByText(name, { exact: true }).first().waitFor();
  const refresh = page.locator('.sheet').getByRole('button', { name: lang.refresh });
  async function layout(step: string) {
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () =>
          document.documentElement.dir === 'rtl' &&
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('dialog[open]')].every(
            (el) => el.scrollWidth <= el.clientWidth
          )
      ),
      step
    );
    if (process.env.DASHBOARD_CAPTURE)
      await page.screenshot({ path: '.localappdata/' + step + '.png', fullPage: true });
  }

  await page.goto(origin);
  await shown(t.map);
  await shown(t.times(2));
  await shown(t.difference(20));
  await shown(t.ratio(10, 13));
  assert.equal(visits.filter((path) => path.endsWith('/events')).length, 0);
  const cell = page.getByRole('button', { name: /בית דגושה פתח/ });
  assert.match(await cell.innerText(), /7\/10/);
  await layout('letter-report');
  await button(t.filters.letter).click();
  assert.equal(await cell.count(), 0);
  await page.getByRole('button', { name: /גימל עיצור/ }).waitFor();
  await button(t.filters.unique).click();
  assert.equal(await cell.count(), 0);
  await button(t.filters.vowel).click();
  await cell.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await dialog.getByText(t.allConditions).waitFor();
  assert.equal(await dialog.locator('li').count(), 2);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert(await cell.evaluate((el) => el === document.activeElement));
  await page.setViewportSize({ width: 1024, height: 768 });
  await layout('letter-tablet');
  await button(t.filters.all).click();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByRole('button', { name: /דלת קמץ/ }).click();
  await dialog.getByText(t.noBoards).waitFor();
  await layout('letter-dialog');
  await button(lang.close).click();
  await button(lang.details).first().click();
  await shown(t.legacyChoice);
  const attempts = page.locator('.tiles');
  assert.equal(await attempts.count(), 10);
  assert.deepEqual(await attempts.first().locator('bdi').allTextContents(), ['בִּ', 'בַּ', 'בֹּ']);
  assert.deepEqual((await page.locator('.picked bdi').allTextContents()).slice(0, 2), [
    'בִּ',
    'בַּ'
  ]);
  await shown(t.correctedChoice);
  assert.equal(await page.getByText(lang.typing).count(), 0);
  await layout('letter-phone');
  await button(t.words).click();
  await shown(lang.correctedWords);
  assert.equal(await page.getByText(t.map).count(), 0);
  assert.equal(await page.locator('.metrics.large dd').first().textContent(), '1');
  await button(t.game).click();
  await shown(t.map);
  assert.equal(await attempts.count(), 0);
  denied = true;
  await button(lang.details).first().click();
  await shown(messages.denied);
  assert.equal(await attempts.count(), 0);
  failed = true;
  await refresh.click();
  await shown(messages.invalidResponse);
  assert.equal(await cell.count(), 0);
  failed = false;
  await refresh.click();
  await shown(t.map);
  const student = page.getByRole('combobox', { name: lang.student, exact: true });
  // מעבר תלמיד כשפירוט קודם עדיין בטעינה חייב לבטל את הבקשה.
  denied = false;
  delayEvents = true;
  const requested = page.waitForRequest('**/current/events');
  const aborted = page.waitForEvent('requestfailed', {
    predicate: (req) => req.url().endsWith('/current/events')
  });
  await button(lang.details).first().click();
  await requested;
  await student.selectOption('shared');
  await aborted;
  releaseEvents!();
  await shown(lang.summaryOnly);
  await shown(t.noTrend);
  await shown(t.noConfusions);
  assert.equal(await attempts.count(), 0);
  await cell.click();
  await dialog.getByText(t.allConditions).waitFor();
  await button(lang.close).click();
  assert.equal(await button(lang.details).count(), 0);
  assert.equal(await button(t.words).count(), 0);
  assert(!visits.some((path) => path.includes('/shared/') && /events|content/.test(path)));
  await student.selectOption('wide');
  await shown(t.scrollMap);
  const table = page.getByRole('table', { name: t.map });
  assert.equal(await table.getByRole('button').count(), 10);
  const lastCell = table.getByRole('button').last();
  await lastCell.focus();
  await page.keyboard.press('Enter');
  await dialog.getByText(t.allConditions).waitFor();
  await button(lang.close).click();
  await page.getByRole('combobox', { name: t.choose }).selectOption({ index: 9 });
  await shown(t.insufficient(5));
  await button(t.showMore).click();
  assert.equal(await page.locator('.sheet article').count(), 11);
  await layout('letter-wide-phone');
  assert(!visits.some((path) => path.includes('/wide/') && /events|content/.test(path)));
  await student.selectOption('empty');
  await shown(lang.noSessions);
  assert.equal(await cell.count(), 0);
  assert.deepEqual(errors, []);
}

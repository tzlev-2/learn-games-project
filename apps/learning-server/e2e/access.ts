import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { type } from 'arktype';
import { lang as t } from '../../teacher-dashboard/src/lib/language';

const ok = type({ ok: 'true', value: 'unknown' });
const ids = type({ id: 'string', revision: 'number' }).array();
const invite = type({ id: 'string', token: 'string' });
const summary = type({
  updatedAt: 'number',
  evaluatorVersion: '1',
  content: { id: 'string', revision: 'number' },
  correctedWords: 'number',
  count: 'number',
  metrics: { errors: 'number', completed: 'number', hints: 'number', started: 'number' }
});

export function teacherApi(page: Page) {
  const origin = new URL(page.url()).origin;
  return async (path: string, method = 'GET', data?: object, expected = 200) => {
    const response = await page.request.fetch(origin + path, {
      method,
      headers: { origin },
      data,
      maxRedirects: 0
    });
    assert.equal(
      response.status(),
      expected,
      method + ' ' + path + ' returned ' + response.status()
    );
    assert.match(response.headers()['cache-control'] ?? '', /no-store/);
    const raw: unknown = await response.json();
    if (expected !== 200) {
      assert.ok(type({ ok: 'false', reason: 'string', '+': 'reject' }).allows(raw));
      return undefined;
    }
    assert.ok(ok.allows(raw));
    return raw.value;
  };
}

export async function savedReport(owner: Page, path: string) {
  const api = teacherApi(owner);
  const meetings = ids.assert(await api(path + '/sessions'));
  const reports = await Promise.all(
    meetings.map(async ({ id }) => {
      const route = path + '/sessions/' + id;
      const value = summary.assert(await api(route + '/summary'));
      return { route, value };
    })
  );
  const corrected = reports.find(({ value }) => value.correctedWords > 0);
  assert.ok(corrected);
  assert.equal(corrected.value.content.revision, 1);
  assert.ok(corrected.value.updatedAt > 0);
  assert.equal(corrected.value.metrics.errors, 1);
  assert.equal(corrected.value.metrics.completed, 3);
  assert.equal(corrected.value.metrics.started, 3);
  assert.equal(corrected.value.correctedWords, 1);
  assert.ok(corrected.value.metrics.hints >= 1);
  const detail = type({
    events: type({ id: 'string', sequence: 'number', type: 'string' }).array()
  }).assert(await api(corrected.route + '/events'));
  assert.ok(detail.events.some((e) => e.type === 'word.edit'));
  assert.equal(new Set(detail.events.map((e) => e.id)).size, corrected.value.count);
  assert.deepEqual(
    detail.events.map((e) => e.sequence),
    detail.events.map((_, i) => i + 1)
  );
  return corrected;
}

/** הבדיקה משווה את גוף התגובה בפועל ולא מסתפקת בהסתרה בממשק. */
export async function verifyRestrictedAccess(
  owner: Page,
  visitor: Page,
  path: string,
  asset: string,
  meeting: Awaited<ReturnType<typeof savedReport>>
) {
  const teacher = teacherApi(owner);
  const other = teacherApi(visitor);
  const profile = type({ email: 'string' }).assert(await other('/v1/me'));
  for (const route of [
    path + '/sessions',
    meeting.route + '/summary',
    meeting.route + '/events',
    path + '/content',
    asset
  ]) {
    await other(route, 'GET', undefined, 403);
  }
  const offer = invite.assert(
    await teacher(path + '/invitations', 'POST', {
      email: profile.email,
      role: 'summary',
      expiresAt: Date.now() + 3600000
    })
  );
  await other('/v1/invitations/accept', 'POST', { token: offer.token });
  await visitor.reload();
  await visitor.getByText(t.summaryOnly, { exact: true }).first().waitFor();
  await visitor.getByText(t.correctedWords, { exact: true }).first().waitFor();
  assert.equal(await visitor.getByRole('button', { name: t.details }).count(), 0);
  assert.equal(await visitor.getByText(t.typing, { exact: true }).count(), 0);
  const result = await other(meeting.route + '/summary');
  assert.deepEqual(result, meeting.value);
  assert.doesNotMatch(
    JSON.stringify(result),
    /added|removed|word\.edit|events|position|errorAt|blocked/
  );
  for (const route of [meeting.route + '/events', path + '/content', asset]) {
    await other(route, 'GET', undefined, 403);
  }
  await teacher(path + '/invitations/' + offer.id, 'DELETE');
  await other(meeting.route + '/summary', 'GET', undefined, 403);
}

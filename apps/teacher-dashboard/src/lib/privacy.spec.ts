import { afterEach, describe, expect, it, vi } from 'vitest';
import { createClient } from './api';
import { cleanupResult, eraseLearner, pendingErasures, summaryFor } from './privacy';

const student = { id: 'target', nickname: 'שַׁחַר', group: null, permissions: [] };
const overview = {
  workspaceId: 'owner',
  learnerId: student.id,
  nickname: student.nickname,
  sessions: 2,
  events: 37,
  assignments: 1,
  versions: 2,
  devices: 4,
  invitations: 3,
  retentionDays: 15,
  eligible: 1,
  before: 123456789
};
const schema = summaryFor('owner', student);

afterEach(() => vi.unstubAllGlobals());

describe('Learner privacy', () => {
  it('rejects mismatched profiles even for identical nicknames', () => {
    expect(schema.allows(overview)).toBe(true);
    for (const patch of [
      { learnerId: 'other' },
      { workspaceId: 'other' },
      { nickname: 'other' },
      { token: 'test' }
    ])
      expect(schema.allows({ ...overview, ...patch })).toBe(false);
  });

  it('requires consistent counts, policy and cutoff, and distinguishes zero from null', () => {
    expect(schema.allows({ ...overview, retentionDays: null, eligible: 0, before: null })).toBe(
      true
    );
    expect(schema.allows({ ...overview, before: 0, eligible: 0 })).toBe(true);
    for (const patch of [
      { before: null },
      { retentionDays: null },
      { retentionDays: 0 },
      { retentionDays: 1.1 },
      { retentionDays: null, before: null },
      { eligible: 3 },
      { eligible: -1 },
      { events: 0.1 },
      { devices: -1 },
      { invitations: -1 },
      { before: Number.MAX_SAFE_INTEGER }
    ])
      expect(schema.allows({ ...overview, ...patch })).toBe(false);
    expect(cleanupResult.allows({ removed: -1 })).toBe(false);
    expect(cleanupResult.allows({ removed: 0 })).toBe(true);
  });

  it('limits recovery to a list of distinct ids and sends only the selected scope', async () => {
    expect(pendingErasures.allows(['a', 'b'])).toBe(true);
    for (const raw of [['a', 'a'], ['../'], [student], [null]])
      expect(pendingErasures.allows(raw)).toBe(false);
    const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ ok: true, value: true })
    );
    vi.stubGlobal('fetch', fetch);
    const client = createClient(vi.fn());
    expect(await eraseLearner(client, overview)).toEqual({ ok: true, value: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/v1/workspaces/owner/learners/target/privacy/erase');
    expect(init).toMatchObject({ method: 'POST', credentials: 'same-origin', cache: 'no-store' });
    expect(JSON.parse(String(init.body))).toEqual({
      workspaceId: 'owner',
      learnerId: 'target',
      confirm: 'erase'
    });
  });
});

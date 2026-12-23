import { afterEach, describe, it, expect, vi } from 'vitest';
import { pin, type Publication } from 'learning-platform';
import { createClient, learnerPath, mediaPath } from './api';
import { catalog } from './catalog';
import { edition, me, type Learner } from './contracts';
import { access, report, timeline, totals } from './reports';
import { emptyDraft, asDraft, maxWords, prepare, replaceFile } from './words';

const items = ['מַיִם', 'חלב', 'לחם'].map((text, i) => ({
  type: 'word' as const,
  id: 'word-' + (i + 1),
  text
}));
const content: Publication = { schemaVersion: 1, title: 'אוכל', items };
const image = { provider: 'private', key: 'photo', version: 'a' };
const ok = (value: unknown) => Response.json({ ok: true, value });

describe('Wordys publication', () => {
  it('keeps speech, pointing, identity and resource version apart from the target', () => {
    const draft = asDraft(content)!;
    draft.items[0].spokenText = 'מים';
    draft.items[0] = replaceFile(draft.items[0], 'image', image);
    const result = prepare(draft, 4);
    expect(result).toMatchObject({ ok: true, value: { expectedRevision: 4, schemaVersion: 1 } });
    expect(result.ok && result.value.items[0]).toEqual({
      id: 'word-1',
      type: 'word',
      text: 'מים',
      vocalizedText: 'מַיִם',
      spokenText: 'מים',
      image
    });
    expect(replaceFile(draft.items[0], 'image')).not.toHaveProperty('image');
    expect(content.items[0]).not.toHaveProperty('image');
    expect(draft.items[0].text).toBe('מַיִם');
  });
  it('rejects duplicate or mismatched targets, incomplete collections and untrusted media', () => {
    const draft = asDraft(content)!;
    expect(prepare(emptyDraft(), 0)).toEqual({ ok: false, reason: 'incomplete' });
    draft.items[1].text = 'מים';
    expect(prepare(draft, 0)).toEqual({ ok: false, reason: 'duplicate' });
    draft.items[1].vocalizedText = 'חלום';
    expect(prepare(draft, 0)).toEqual({ ok: false, reason: 'mismatch' });
    draft.items[0].image = { ...image, provider: 'public' };
    expect(prepare(draft, 0)).toEqual({ ok: false, reason: 'unsupported' });
    expect(mediaPath('w', draft.items[0].image)).toBeNull();
    expect(mediaPath('w', { ...image, key: '..' })).toBeNull();
    expect(mediaPath('w', image)).toBe('/v1/workspaces/w/media/photo/a');
  });
  it('supports a single word and the full publication range without losing item ids', () => {
    const draft = emptyDraft();
    expect(draft.items).toHaveLength(1);
    draft.title = content.title;
    draft.items[0].text = items[0].text;
    expect(prepare(draft, 0).ok).toBe(true);
    const all = Array.from({ length: maxWords + 1 }, (_, i) => ({
      type: 'word' as const,
      id: 'w' + i,
      text: 'term' + i
    }));
    for (const n of [1, 2, 4, maxWords]) {
      const row = { ...content, items: all.slice(0, n) };
      const loaded = asDraft(row);
      expect(loaded?.items).toEqual(row.items);
      expect(prepare(loaded!, 2)).toMatchObject({ ok: true, value: { items: row.items } });
    }
    for (const outOfBounds of [[], all]) {
      const row = { ...content, items: outOfBounds };
      expect(asDraft(row)).toBeNull();
      expect(prepare(row, 2).ok).toBe(false);
    }
  });
  it('does not drop other kinds or accept unknown document versions', () => {
    expect(
      asDraft({
        ...content,
        items: [
          items[0],
          {
            id: 'question',
            type: 'choice',
            prompt: 'Choose',
            correctId: 'a',
            options: [
              { id: 'a', text: 'A' },
              { id: 'b', text: 'B' }
            ]
          }
        ]
      })
    ).toBeNull();
    expect(edition.allows({ ...content, revision: 1 })).toBe(true);
    for (const schemaVersion of [0, 2, undefined, '1']) {
      expect(edition.allows({ ...content, revision: 1, schemaVersion })).toBe(false);
    }
    expect(edition.allows({ ...content, revision: 1, items: [items[0], items[0]] })).toBe(false);
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('API boundary', () => {
  it('uses the cookie of this origin, sends the reviewed revisions and surfaces conflicts', async () => {
    const fetch = vi.fn(
      async (_path: string, _init: RequestInit) => new Response(null, { status: 409 })
    );
    vi.stubGlobal('fetch', fetch);
    const api = createClient(vi.fn());
    const root = learnerPath('team', 'student');
    expect(await api.assign(root, { id: 'book', revision: 4 }, 2)).toEqual({
      ok: false,
      reason: 'conflict'
    });
    const [path, init] = fetch.mock.calls[0];
    expect(path).toBe('/v1/workspaces/team/learners/student/content/book/assign');
    expect(init).toMatchObject({
      credentials: 'same-origin',
      cache: 'no-store',
      mode: 'same-origin',
      method: 'POST'
    });
    expect(JSON.parse(String(init.body))).toEqual({
      schemaVersion: 1,
      expectedRevision: 2,
      source: { id: 'book', revision: 4 }
    });
  });
  it('stops at the first incorrect response and fails closed on session expiry', async () => {
    const expire = vi.fn();
    const api = createClient(expire);
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({ ...content, revision: 2 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetch);
    expect(await api.request('/v1/me', me)).toEqual({ ok: false, reason: 'invalidResponse' });
    expect(await api.read('root', { id: 'a', revision: 1 })).toEqual({
      ok: false,
      reason: 'invalidResponse'
    });
    expect(await api.list('/v1/workspaces/x/content')).toEqual({ ok: false, reason: 'expired' });
    expect(expire).toHaveBeenCalledOnce();
  });
  it('reads the hidden list with the library and never shows a partial catalogue', async () => {
    const replies: Record<string, unknown> = {
      'w/content': [{ id: 'book', revision: 1 }],
      'w/content/book?revision=1': { ...content, revision: 1 },
      'w/learners/s/content': [],
      'w/learners/s/visibility': ['default-box-fruits', 'book']
    };
    vi.stubGlobal('fetch', async (path: string) =>
      path in replies ? ok(replies[path]) : new Response(null, { status: 503 })
    );
    const api = createClient(vi.fn());
    expect(await catalog(api, 'w', 'w/learners/s')).toEqual({
      ok: true,
      value: {
        rows: [{ id: 'book', data: { ...content, revision: 1 }, personal: undefined }],
        hidden: ['default-box-fruits', 'book']
      }
    });
    replies['w/learners/s/visibility'] = { hidden: [] };
    expect(await catalog(api, 'w', 'w/learners/s')).toEqual({
      ok: false,
      reason: 'invalidResponse'
    });
    delete replies['w/learners/s/visibility'];
    expect(await catalog(api, 'w', 'w/learners/s')).toEqual({ ok: false, reason: 'unavailable' });
  });
  it('discards late requests from old views', async () => {
    const api = createClient(vi.fn());
    vi.stubGlobal('fetch', async () => ok({ id: 'c', revision: 1 }));
    const request = api.request('/v1/old', pin);
    api.close();
    expect((await request).ok).toBe(false);
  });
  it('follows pages and rejects repeated rows', async () => {
    const api = createClient(vi.fn());
    const rows = Array.from({ length: 100 }, (_, i) => ({ id: 'doc' + i, revision: 1 }));
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(ok(rows))
      .mockResolvedValueOnce(ok([{ id: 'last', revision: 2 }]))
      .mockResolvedValueOnce(ok(rows))
      .mockResolvedValueOnce(ok(rows));
    vi.stubGlobal('fetch', fetch);
    const result = await api.list('/list');
    expect(result.ok && result.value.length).toBe(101);
    expect(fetch.mock.calls[1][0]).toBe('/list?after=doc99');
    expect(await api.list('/list')).toEqual({ ok: false, reason: 'invalidResponse' });
  });
});

const viewer: Learner = {
  id: 'a',
  nickname: 'test',
  group: null,
  permissions: ['learning.summary.read']
};
const scores = { started: 2, completed: 1, errors: 1, hints: 0 };
const info = {
  schemaVersion: 1 as const,
  content: { id: 'a', revision: 2 },
  gameId: 'wordys-game',
  skillId: 'spelling',
  updatedAt: 200,
  correctedWords: 1,
  count: 4,
  metrics: scores
};
const session = { id: 's', info, scores };
describe('reports', () => {
  it('does not fetch events or content for summary readers', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        ok([
          { id: 'first', revision: 2 },
          { id: 'second', revision: 1 }
        ])
      )
      .mockResolvedValueOnce(ok(info))
      .mockResolvedValueOnce(ok({ ...info, updatedAt: 300 }));
    vi.stubGlobal('fetch', fetch);
    const api = createClient(vi.fn());
    const result = await report(api, 'root', viewer);
    expect(result.ok && result.value.map((s) => s.id)).toEqual(['second', 'first']);
    expect(result.ok && totals(result.value)).toEqual({
      started: 4,
      completed: 2,
      errors: 2,
      hints: 0,
      correctedWords: 2
    });
    expect(await timeline(api, 'root', viewer, session)).toEqual({ ok: false, reason: 'denied' });
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(access({ ...viewer, permissions: ['learning.typing.read'] })).toMatchObject({
      typing: false
    });
  });
  it('requires both event and typing permissions for corrected keystrokes', async () => {
    const edit = { word: 'abc', position: 1, removed: '', blocked: false, source: 'virtual' };
    const events = [
      { type: 'word.started', data: { word: 'abc', beginner: false } },
      { type: 'word.edit', data: { ...edit, added: 'b', errorAt: 1 } },
      { type: 'word.hint', data: { word: 'abc', beginner: false } },
      { type: 'word.edit', data: { ...edit, added: 'a', errorAt: 0 } }
    ].map((e, i) => ({ ...e, sequence: i + 1, id: 'event' + i, at: i }));
    vi.stubGlobal('fetch', async () => ok({ ...info, events, redacted: false }));
    const api = createClient(vi.fn());
    const learner: Learner = {
      ...viewer,
      permissions: [...viewer.permissions, 'learning.events.read']
    };
    const restricted = await timeline(api, 'root', learner, session);
    expect(restricted).toMatchObject({ ok: true, value: { edits: [], redacted: true } });
    expect(restricted.ok && restricted.value.activity.map((e) => e.type)).toEqual([
      'word.started',
      'word.hint'
    ]);
    learner.permissions.push('learning.typing.read');
    const full = await timeline(api, 'root', learner, session);
    expect(full.ok && full.value.edits[1].correction).toBe('withHint');
    vi.stubGlobal('fetch', async () => ok({ ...info, events, redacted: true }));
    expect(await timeline(api, 'root', learner, session)).toMatchObject({
      ok: true,
      value: { edits: [] }
    });
    vi.stubGlobal('fetch', async () =>
      ok({ ...info, events, redacted: false, content: { id: 'other', revision: 2 } })
    );
    expect((await timeline(api, 'root', learner, session)).ok).toBe(false);
  });
});

import { describe, expect, it } from 'bun:test';
import { ok, fail } from 'learning-platform';
import {
  createHttpApi,
  connectionFor,
  accepts,
  letters,
  download,
  records,
  type Collection,
  type DeviceApi,
  type DeviceStore,
  type Transfer
} from '../src';

const scope = { workspaceId: 'w', learnerId: 'l', deviceId: 'd' };
const info = { ...scope, nickname: 'nickname', expiresAt: 500 };
const grant = { ...info, token: 'sample-device-token-000000' };
const challenge = { claimToken: 'sample-claim-token-00000', code: '100002', expiresAt: 420 };
const stream = { ...scope, schemaVersion: 1, session: 's' };
const activity = {
  gameId: 'wordys-game',
  skillId: 'spelling',
  content: { id: 'words', revision: 2 }
};
const event = {
  id: 'e1',
  sequence: 1,
  type: 'word.started',
  at: 10,
  data: { word: 'sample', beginner: false }
};
const ref = { provider: 'private', key: 'file', version: 'v2' };
const collection: Collection = {
  id: 'words',
  data: {
    schemaVersion: 1,
    title: 'Example',
    revision: 2,
    items: [{ type: 'word', id: 'w', text: 'sample', image: ref }]
  },
  assets: [{ kind: 'image', itemId: 'w', blob: new Blob(['ok'], { type: 'image/png' }), size: 2 }]
};
const fixtures = {
  connection: { schemaVersion: 2, grant, tracking: true },
  cursor: { ...stream, ...activity, written: 1, confirmed: 0 },
  envelope: { ...stream, value: { schemaVersion: 1, ...activity, events: [event] } },
  library: { ...scope, schemaVersion: 1, collections: [collection] }
};

describe('versioned documents', () => {
  for (const [name, reader] of Object.entries(records)) {
    const row = fixtures[name as keyof typeof fixtures];
    it(name + ' reads repeatedly without mutation and refuses invalid or future data', () => {
      const result = reader.read(row);
      expect(result.ok).toBe(true);
      expect(reader.read(row)).toEqual(result);
      const current = Math.max(...Object.keys(reader.versions).map(Number));
      for (const schemaVersion of [null, undefined, '1', -1, 0, 1.5, current + 1, 900]) {
        const input = { ...row, schemaVersion };
        expect(reader.read(input).ok).toBe(false);
        expect(input.schemaVersion).toBe(schemaVersion);
      }
      expect(reader.read({ ...row, extra: 1 }).ok).toBe(false);
      expect(reader.read({ schemaVersion: 1 }).ok).toBe(false);
    });
  }
  it('retains the original deadline and requires explicit null for a permanent grant', () => {
    const row = fixtures.connection;
    const old = { ...row, schemaVersion: 1 };
    expect(records.connection.read(old)).toEqual(ok(connectionFor(grant, true)));
    expect(old.schemaVersion).toBe(1);
    const permanent = { ...row, grant: { ...grant, expiresAt: null } };
    expect(records.connection.read(permanent).ok).toBe(true);
    expect(records.connection.read({ ...row, grant: { ...grant, extra: true } }).ok).toBe(false);
    expect(records.connection.read({ ...permanent, schemaVersion: 1 }).ok).toBe(false);
    for (const expiresAt of [0, undefined, '']) {
      expect(records.connection.read({ ...row, grant: { ...grant, expiresAt } }).ok).toBe(false);
    }
  });
  it('migrates only the Wordys choice for every supported grant and validates both revisions', () => {
    for (const schemaVersion of [1, 2]) {
      for (const tracking of [true, false]) {
        for (const expiresAt of schemaVersion === 1 ? [500] : [500, null]) {
          const previous = { schemaVersion, tracking, grant: { ...grant, expiresAt } };
          const before = structuredClone(previous);
          const next = connectionFor(previous.grant, tracking);
          expect(records.connection.read(previous)).toEqual(ok(next));
          expect(records.connection.read(next)).toEqual(ok(next));
          expect(next.tracking[letters.gameId]).toEqual({ enabled: false, revision: 0 });
          expect(next.tracking['wordys-game']).toEqual({ enabled: tracking, revision: 0 });
          expect(previous).toEqual(before);
        }
      }
    }
    const current = connectionFor(grant);
    for (const patch of [
      { tracking: true },
      { tracking: { ...current.tracking, extra: true } },
      { tracking: { ...current.tracking, [letters.gameId]: { enabled: true, revision: -1 } } },
      { tracking: { ...current.tracking, 'wordys-game': { enabled: true } } },
      { grant: { ...grant, expiresAt: undefined } }
    ])
      expect(records.connection.read({ ...current, ...patch })).toEqual(fail('invalid'));
  });
  it('does not silently attach older consent to the profile that opened the game', () => {
    const current = connectionFor(grant, true);
    const old = { schemaVersion: 3, grant, tracking: current.tracking };
    old.tracking[letters.gameId] = { enabled: true, revision: 5 };
    expect(records.connection.read(old)).toEqual(ok(current));
    for (const letterProfile of [undefined, '', false, 'x'.repeat(257)])
      expect(records.connection.read({ ...current, letterProfile })).toEqual(fail('invalid'));
    const next = { ...current, letterProfile: 'local' };
    expect(records.connection.read(next)).toEqual(ok(next));
  });
  it('preserves pinned v1 queues and accepts only letter recognition without a pin', () => {
    const cursor = { ...stream, ...letters, written: 1, confirmed: 0 };
    const envelope = { ...stream, value: { schemaVersion: 1, ...letters, events: [event] } };
    for (const name of ['cursor', 'envelope'] as const) {
      const reader = records[name];
      const old = fixtures[name];
      const next = { ...old, schemaVersion: 2 };
      expect(reader.read(old)).toEqual(ok(next));
      expect(reader.read(next)).toEqual(ok(next));
      const unpinned = name === 'cursor' ? cursor : envelope;
      expect(reader.read(unpinned)).toEqual(fail('invalid'));
      const current = { ...unpinned, schemaVersion: 2 };
      expect(reader.read(current)).toEqual(ok(current));
      for (const invalid of [{ gameId: 'wordys-game' }, { skillId: 'wrong' }]) {
        const patch = name === 'cursor' ? invalid : { value: { ...envelope.value, ...invalid } };
        expect(reader.read({ ...current, ...patch })).toEqual(fail('invalid'));
      }
    }
    // גרסה 1 התירה כל מזהה פעילות עם תוכן. שימור אינו הרשאה לשליחה.
    const archived = { ...fixtures.cursor, ...letters };
    expect(records.cursor.read(archived)).toEqual(ok({ ...archived, schemaVersion: 2 }));
    expect(accepts('find-letter-game', archived)).toBe(false);
    expect(accepts('wordys-game', archived)).toBe(false);
    expect(accepts('wordys-game', { ...activity, skillId: 'other' })).toBe(false);
  });
  it('validates media metadata, nested format, progress and sequence', () => {
    for (const patch of [
      { data: { ...collection.data, schemaVersion: 2 } },
      { assets: [] },
      { assets: [{ ...collection.assets[0], size: 5 }] },
      { assets: [{ ...collection.assets[0], itemId: 'other' }] },
      { assets: [{ ...collection.assets[0], blob: new Blob(['ok'], { type: 'audio/mpeg' }) }] }
    ]) {
      expect(
        records.library.read({ ...fixtures.library, collections: [{ ...collection, ...patch }] }).ok
      ).toBe(false);
    }
    expect(records.cursor.read({ ...fixtures.cursor, confirmed: 2 }).ok).toBe(false);
    expect(
      records.envelope.read({
        ...stream,
        value: { ...fixtures.envelope.value, events: [event, event] }
      }).ok
    ).toBe(false);
  });
});

it('uses only the device bearer, rejects expired values before requesting and handles pending claims', async () => {
  const requests: { url: string; init: RequestInit }[] = [];
  let now = 100;
  const answers = [challenge, null, grant, info];
  const api = createHttpApi(
    async (url, init = {}) => {
      requests.push({ url: String(url), init });
      const value = answers.shift();
      return value
        ? Response.json({ ok: true, value })
        : Response.json({ ok: false, reason: 'pending' }, { status: 409 });
    },
    () => now
  );
  const signal = new AbortController().signal;
  expect(await api.start(signal)).toEqual(ok(challenge));
  expect(await api.claim(challenge, signal)).toEqual({ ok: false, reason: 'pending' });
  expect(await api.claim(challenge, signal)).toEqual(ok(grant));
  expect(await api.verify(grant, signal)).toEqual(ok(info));
  now = 500;
  expect(await api.verify(grant, signal)).toEqual(fail('forbidden'));
  expect(requests.map((r) => r.url)).toEqual([
    '/v1/pairings',
    '/v1/pairings/claim',
    '/v1/pairings/claim',
    '/v1/device'
  ]);
  for (const { init, url } of requests) {
    expect(init.credentials).toBe('omit');
    expect(init.cache).toBe('no-store');
    expect(init.redirect).toBe('error');
    expect(new Headers(init.headers).get('authorization')).toBe(
      url === '/v1/device' ? 'Bearer ' + grant.token : null
    );
  }
});

it('downloads a paginated snapshot atomically and never installs a partial edition', async () => {
  const pages = Array.from({ length: 101 }, (_, index) => ({ id: 'c' + index, revision: 2 }));
  const calls: string[] = [];
  const committed: unknown[] = [];
  const identity: DeviceApi = {
    start: async () => ok(challenge),
    preview: async () => fail('invalid'),
    claim: async () => ok(grant),
    verify: async () => ok(info)
  };
  const transfer: Transfer = {
    identity,
    grant,
    signal: new AbortController().signal,
    now: () => 1,
    store: {
      cache: async (_, next) => {
        if (next) committed.push(next);
        return ok(next ?? null);
      }
    } as DeviceStore
  };
  const source = {
    list: async (_: unknown, __: unknown, after?: string) => {
      calls.push(after ?? 'start');
      return ok(after ? pages.slice(100) : pages.slice(0, 100));
    },
    read: async () => ok(collection.data),
    fetchAsset: async () => ok(collection.assets[0].blob)
  };
  expect(await download(transfer, source, async () => false)).toEqual(fail('invalid'));
  expect(committed).toHaveLength(0);
  expect((await download(transfer, source, async () => true)).ok).toBe(true);
  expect(calls).toEqual(['start', 'c99', 'start', 'c99']);
  expect(committed).toHaveLength(1);
  identity.verify = async () => ok({ ...info, workspaceId: 'other' });
  expect(await download(transfer, source, async () => true)).toEqual(fail('forbidden'));
  expect(committed).toHaveLength(1);
});

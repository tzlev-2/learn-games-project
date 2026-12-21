import { describe, expect, it } from 'bun:test';
import { ok, fail } from 'learning-platform';
import {
  createHttpApi,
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
      for (const schemaVersion of [null, undefined, '1', -1, 0, 1.5, row.schemaVersion + 1, 900]) {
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
    expect(records.connection.read(old)).toEqual({ ok: true, value: row });
    expect(old.schemaVersion).toBe(1);
    const permanent = { ...row, grant: { ...grant, expiresAt: null } };
    expect(records.connection.read(permanent).ok).toBe(true);
    expect(records.connection.read({ ...row, grant: { ...grant, extra: true } }).ok).toBe(false);
    expect(records.connection.read({ ...permanent, schemaVersion: 1 }).ok).toBe(false);
    for (const expiresAt of [0, undefined, '']) {
      expect(records.connection.read({ ...row, grant: { ...grant, expiresAt } }).ok).toBe(false);
    }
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

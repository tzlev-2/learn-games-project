import { expect, test } from 'bun:test';
import { fail, ok, type Edition, type Resource } from 'learning-platform';
import {
  maxUploadBytes,
  readMetadata,
  referencedAs
} from '../../../../packages/learning-platform/src/media';
import { prepareUpload } from '../../../../packages/learning-platform/src/media/upload';
import { createMediaApi } from '../../src/media';
import { jpeg, png, mp3, silence } from './fixtures';
import { teacher } from './server';

const origin = {
  key: '22315a44-a77f-491c-8f31-47cc7d87c317',
  workspaceId: 'w',
  subject: 'teacher',
  receivedAt: 100
};
const metadata = {
  ...origin,
  schemaVersion: 1,
  mime: 'image/png',
  size: png.length,
  width: 4,
  height: 4,
  scope: 'library'
} as const;
const image = { provider: 'private', key: origin.key, version: 'a'.repeat(64) } as const;

test('immutable v1 metadata and only explicit known versions', () => {
  const raw = Object.freeze({ ...metadata });
  const result = readMetadata(raw);
  expect(result).toEqual({ ok: true, value: metadata, from: 1 });
  if (result.ok) expect(readMetadata(result.value)).toEqual(result);
  expect(readMetadata({ ...raw, schemaVersion: 2 })).toEqual({ ok: false, reason: 'future' });
  for (const bad of [
    null,
    [],
    1,
    { ...raw, schemaVersion: undefined },
    { ...raw, schemaVersion: '1' },
    { ...raw, schemaVersion: -1 },
    { ...raw, scope: 'learner' },
    { ...raw, size: -1 },
    { ...raw, durationMs: 1 },
    { ...raw, height: 0 },
    { ...raw, width: 8192, height: 8192 }
  ])
    expect(readMetadata(bad)).toEqual({ ok: false, reason: 'invalid' });
});

test('each supported format rejects truncated, mislabeled and damaged input', () => {
  const formats = [
    ['image/png', png],
    ['image/jpeg', jpeg],
    ['audio/wav', silence()],
    ['audio/mpeg', mp3]
  ] as const;
  for (const [mime, bytes] of formats) {
    expect(prepareUpload(origin, mime, bytes).ok).toBe(true);
    for (const [other] of formats) {
      if (mime !== other) expect(prepareUpload(origin, other, bytes).ok).toBe(false);
    }
    for (let i = 0; i < bytes.length; i++) {
      // מסגרת MP3 ראשונה שלמה היא קובץ עצמאי תקין גם בלי המסגרת השנייה.
      if (mime === 'audio/mpeg' && i === 44 + 72) continue;
      expect(prepareUpload(origin, mime, bytes.subarray(0, i)).ok).toBe(false);
    }
    expect(prepareUpload(origin, mime, Uint8Array.of(...bytes, 42)).ok).toBe(false);
  }
  const corrupted = png.slice();
  corrupted[44] ^= 1;
  expect(prepareUpload(origin, 'image/png', corrupted).ok).toBe(false);
  const large = jpeg.slice();
  const sof = large.indexOf(0xc0);
  large[sof + 4] = 100;
  expect(prepareUpload(origin, 'image/jpeg', large).ok).toBe(false);
  const malformed = silence();
  malformed[32] = 4;
  expect(prepareUpload(origin, 'audio/wav', malformed).ok).toBe(false);
  expect(prepareUpload(origin, 'audio/wav', silence(16000 * 120 + 2)).ok).toBe(false);
  expect(prepareUpload(origin, 'audio/wav', silence(16000 * 120)).ok).toBe(true);
  const damagedTag = mp3.slice();
  damagedTag[9] = 255;
  expect(prepareUpload(origin, 'audio/mpeg', damagedTag).ok).toBe(false);
});

test('extra WAV chunks are removed and duration is based on actual samples', () => {
  const wav = silence();
  const tagged = Uint8Array.of(...wav, ...new TextEncoder().encode('LIST'), 2, 0, 0, 0, 1, 2);
  new DataView(tagged.buffer).setUint32(4, tagged.length - 8, true);
  expect(prepareUpload(origin, 'audio/wav', tagged)).toMatchObject({
    ok: true,
    value: { metadata: { mime: 'audio/wav', durationMs: 10, size: wav.length }, bytes: wav }
  });
});

function edition(audio: Resource, revision = 1): Edition {
  return {
    schemaVersion: 1,
    title: 'set',
    revision,
    items: [{ type: 'word', id: 'one', text: 'one', audio }]
  };
}

test('the reference must match provider, key, version and one unambiguous role', () => {
  expect(referencedAs(edition(image), image)).toBe('audio');
  expect(referencedAs(edition({ ...image, provider: 'other' }), image)).toBeUndefined();
  expect(referencedAs(edition({ ...image, key: 'other' }), image)).toBeUndefined();
  expect(referencedAs(edition({ ...image, version: 'other' }), image)).toBeUndefined();
  expect(
    referencedAs(
      { ...edition(image), items: [{ type: 'word', id: 'one', text: 'one', image, audio: image }] },
      image
    )
  ).toBeUndefined();
});

test('even a mismatched persisted assignment cannot serve a wrong revision or media type', async () => {
  const prepared = prepareUpload(origin, 'image/png', png);
  const path =
    '/v1/workspaces/w/learners/a/media/' +
    image.key +
    '/' +
    image.version +
    '?contentId=words&revision=1';
  for (const revision of [1, 2]) {
    let calls = 0;
    const { app } = createMediaApi({
      store: {
        read: async () => {
          calls++;
          return prepared;
        },
        create: async () => fail('storage')
      },
      authenticate: async () => teacher,
      now: () => 1,
      readContent: async () => ok(edition(image, revision))
    });
    const res = await app.request(path);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, reason: 'corrupt' });
    expect(calls).toBe(revision === 1 ? 1 : 0);
  }
});

test('size enforcement while streaming does not rely on declared length or write a partial object', async () => {
  let writes = 0;
  const { app } = createMediaApi({
    store: {
      read: async () => fail('storage'),
      create: async () => {
        writes++;
        return ok(image);
      }
    },
    authenticate: async () => teacher,
    now: () => 1,
    readContent: async () => fail('not_found')
  });
  const post = (body: ReadableStream<Uint8Array>, length?: number) =>
    app.request('/v1/workspaces/w/media', {
      method: 'POST',
      body,
      headers: {
        'content-type': 'image/png',
        ...(length === undefined ? {} : { 'content-length': String(length) })
      }
    });
  for (const size of [undefined, 1]) {
    const body = new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array(maxUploadBytes));
        c.enqueue(Uint8Array.of(0));
        c.close();
      }
    });
    expect((await post(body, size)).status).toBe(413);
  }
  const partial = new ReadableStream({
    start(c) {
      c.enqueue(png);
      c.close();
    }
  });
  expect((await post(partial, png.length + 1)).status).toBe(400);
  expect(writes).toBe(0);
});

import assert from 'node:assert/strict';
import type { Resource } from 'learning-platform';
import { jpeg, png, silence, mp3 } from './fixtures.ts';

const workspace = '/v1/workspaces/w';
const library = workspace + '/media';
const learner = workspace + '/learners/a';
const target = learner + '/content/words';
const source = workspace + '/content/words';
const word = { id: 'one', type: 'word', text: 'one' };
const sheet = { schemaVersion: 1, title: 'words', expectedRevision: 0 };
const file = (ref: Resource) => '/' + ref.key + '/' + ref.version;
const assigned = (ref: Resource, revision = 1) =>
  learner + '/media' + file(ref) + '?contentId=words&revision=' + revision;
type Mutation = (original: Uint8Array) => Uint8Array;
type Replace = (ref: Resource, change: Mutation) => Promise<Uint8Array>;

export async function mediaContract(
  fetch: (request: Request) => Promise<Response>,
  replace: Replace
) {
  async function send(
    path: string,
    role: string,
    status = 200,
    method = 'GET',
    body?: Uint8Array<ArrayBuffer> | string,
    mime = 'application/json'
  ) {
    const response = await fetch(
      new Request('http://localhost' + path, {
        method,
        headers: { 'x-test-role': role, 'content-type': mime },
        body
      })
    );
    assert.equal(response.status, status, [role, method, path, response.status].join(' '));
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
    if (status !== 200) {
      const result = await response.json();
      assert.equal(result.ok, false);
      assert.equal(result.value, undefined);
    }
    return response;
  }

  async function upload(body: Uint8Array<ArrayBuffer>, mime: string): Promise<Resource> {
    const response = await send(library, 'teacher', 200, 'POST', body, mime);
    const { ok, value } = await response.json();
    assert.equal(ok, true);
    assert.deepEqual(Object.keys(value).sort(), ['key', 'provider', 'version']);
    assert.equal(value.provider, 'private');
    assert.match(value.key, /^[a-f0-9-]{36}$/);
    assert.match(value.version, /^[a-f0-9]{64}$/);
    return value;
  }

  async function verify(path: string, role: string, mime: string, expected: Uint8Array) {
    const response = await send(path, role);
    assert.equal(response.headers.get('content-type'), mime);
    assert.equal(response.headers.get('content-length'), String(expected.length));
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), expected);
  }

  for (const role of ['guest', 'device', 'summary', 'foreign', 'reader', 'publisher'])
    await send(library, role, role === 'guest' ? 401 : 403, 'POST', png, 'image/png');
  await send(library, 'teacher', 400, 'POST', jpeg, 'image/png');
  await send(library, 'teacher', 400, 'POST', png, 'image/png;charset=utf-8');
  await send(library, 'teacher', 400, 'POST', '<svg/>', 'image/svg+xml');
  await send(library, 'teacher', 400, 'POST', png.slice(0, 8), 'image/png');
  await send(library, 'teacher', 413, 'POST', new Uint8Array(5242881), 'image/png');

  const image = await upload(png, 'image/png');
  const wav = silence(160000);
  const audio = await upload(wav, 'audio/wav');
  const other = await upload(jpeg, 'image/jpeg');
  const speech = await upload(mp3, 'audio/mpeg');
  const asset = library + file(image);
  await verify(asset, 'reader', 'image/png', png);
  await verify(library + file(speech), 'teacher', 'audio/mpeg', mp3.slice(44));
  await send(asset, 'device', 403);
  await send(asset, 'foreign', 403);
  await send(asset, 'guest', 401);
  await send(asset.replace('/w/', '/outside/'), 'foreign', 404);
  await send(library + '/%2F/' + image.version, 'teacher', 400);
  const wrongVersion = { ...image, version: audio.version };
  await send(library + file(wrongVersion), 'teacher', 404);
  await send(assigned(image), 'device', 404);
  for (const ref of [
    wrongVersion,
    { ...image, provider: 'public' },
    { ...image, key: '../invalid' }
  ]) {
    const input = JSON.stringify({ ...sheet, items: [{ ...word, image: ref }] });
    await send(source, 'teacher', 403, 'PUT', input);
  }
  const input = JSON.stringify({ ...sheet, items: [{ ...word, image, audio }] });
  await send(target, 'publisher', 403, 'PUT', input);
  await send(source.replace('/w/', '/outside/'), 'foreign', 403, 'PUT', input);
  await send(source, 'teacher', 200, 'PUT', input);
  const assign = (revision: number) =>
    JSON.stringify({
      schemaVersion: 1,
      expectedRevision: revision - 1,
      source: { id: 'words', revision }
    });
  await send(target + '/assign', 'teacher', 200, 'POST', assign(1));
  await verify(assigned(image), 'device', 'image/png', png);
  await verify(assigned(audio), 'device', 'audio/wav', wav);
  await send(assigned(image), 'summary', 403);
  await send(assigned(image), 'reader', 403);
  await send(assigned(image).replace('/a/', '/b/'), 'device', 403);
  await send(assigned(image).replace('words', 'other'), 'device', 404);
  await send(assigned(wrongVersion), 'device', 403);
  await send(assigned(other), 'device', 403);
  await send(assigned(image, 2), 'device', 404);
  for (const suffix of [
    '',
    '?revision=1',
    '?contentId=words',
    '?contentId=words&revision=01',
    '?contentId=words&revision=1&revision=2',
    '?contentId=words&revision=1&contentId=words',
    '?contentId=words&revision=2147483648'
  ]) {
    await send(learner + '/media' + file(image) + suffix, 'device', 400);
  }
  await send(
    source,
    'teacher',
    200,
    'PUT',
    JSON.stringify({
      ...sheet,
      expectedRevision: 1,
      items: [{ ...word, image: other }]
    })
  );
  await send(target + '/assign', 'teacher', 200, 'POST', assign(2));
  await send(assigned(image, 2), 'device', 403);
  await verify(assigned(image), 'device', 'image/png', png);
  await verify(
    assigned(other, 2),
    'device',
    'image/jpeg',
    Uint8Array.of(255, 216, ...jpeg.slice(38))
  );

  // שיבוש מכוון של העותק הסינתטי באחסון. אין תיקון או החלפה שקטים בקריאה ובפרסום.
  const original = await replace(image, (object) => object);
  for (const change of [
    futureVersion,
    missingVersion,
    (data: Uint8Array) => data.slice(0, -1),
    (data: Uint8Array) => {
      const changed = data.slice();
      changed[changed.length - 1] ^= 1;
      return changed;
    }
  ]) {
    const damaged = change(original);
    await replace(image, () => damaged);
    await send(asset, 'teacher', 500);
    await send(assigned(image), 'device', 500);
    await send(
      source,
      'teacher',
      403,
      'PUT',
      JSON.stringify({
        ...sheet,
        expectedRevision: 2,
        items: [{ ...word, image }]
      })
    );
    assert.deepEqual(await replace(image, () => original), damaged);
    await verify(asset, 'teacher', 'image/png', png);
  }
  return image;
}

function updateHeader(data: Uint8Array, replace: (value: string) => string) {
  const length = new DataView(data.buffer, data.byteOffset).getUint32(0);
  const header = new TextDecoder().decode(data.subarray(4, 4 + length));
  const result = data.slice();
  const updated = replace(header);
  assert.notEqual(updated, header);
  assert.equal(updated.length, header.length);
  result.set(new TextEncoder().encode(updated), 4);
  return result;
}
const futureVersion = (data: Uint8Array) =>
  updateHeader(data, (value) => value.replace('"schemaVersion":1', '"schemaVersion":2'));
const missingVersion = (data: Uint8Array) =>
  updateHeader(data, (value) => value.replace('schemaVersion', 'unknownNumber'));

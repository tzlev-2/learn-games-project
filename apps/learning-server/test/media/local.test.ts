import { expect, test } from 'bun:test';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localMediaStore } from '../../src/media/local';
import { mediaContract } from './contract';
import { png } from './fixtures';
import { teacher, testServer } from './server';
import { prepareUpload } from '../../../../packages/learning-platform/src/media/upload';

async function temporary(run: (directory: string) => Promise<void>) {
  const directory = await mkdtemp(join(tmpdir(), 'lg-media-'));
  try {
    await run(directory);
  } finally {
    await rm(directory, { recursive: true });
  }
}

test('private media contract on disk, reopening and policy for image vs. audio', () =>
  temporary(async (directory) => {
    const { app } = testServer(localMediaStore(directory));
    const image = await mediaContract(
      async (request) => app.fetch(request),
      async (ref, change) => {
        const paths = await readdir(directory, { recursive: true });
        const path = paths.find((p) => p.endsWith('/' + ref.key + '/' + ref.version));
        if (!path) throw new Error('missing test file');
        const original = Uint8Array.from(await readFile(join(directory, path)));
        await writeFile(join(directory, path), change(original));
        return original;
      }
    );

    const reopened = localMediaStore(directory);
    expect(await reopened.read('w', image)).toMatchObject({
      ok: true,
      value: {
        metadata: {
          schemaVersion: 1,
          workspaceId: 'w',
          key: image.key,
          scope: 'library',
          subject: teacher.subject,
          receivedAt: 123456,
          mime: 'image/png',
          size: png.length,
          width: 4,
          height: 4
        },
        bytes: png
      }
    });
    const { mediaPolicy } = testServer(reopened);
    const scope = { workspaceId: 'w', learnerId: 'a' };
    expect(await mediaPolicy(teacher, scope, image, 'image')).toBe(true);
    expect(await mediaPolicy(teacher, scope, image, 'audio')).toBe(false);
    expect(await mediaPolicy({ ...teacher, learners: ['b'] }, scope, image, 'image')).toBe(false);
    expect(await mediaPolicy(teacher, { ...scope, workspaceId: 'x' }, image)).toBe(false);

    expect(await reopened.remove('x', image)).toEqual({ ok: true, value: true });
    expect(await reopened.remove('w', { ...image, key: '..' })).toEqual({
      ok: false,
      reason: 'invalid'
    });
    expect((await reopened.read('w', image)).ok).toBe(true);
    for (let i = 0; i < 2; i++)
      expect(await reopened.remove('w', image)).toEqual({ ok: true, value: true });
    expect(await localMediaStore(directory).read('w', image)).toEqual({
      ok: false,
      reason: 'not_found'
    });
    expect((await readdir(directory, { recursive: true })).some((p) => p.includes(image.key))).toBe(
      false
    );
  }));

test('one writer wins a race and a failed provider sends no successful receipt', () =>
  temporary(async (directory) => {
    const store = localMediaStore(directory);
    const upload = prepareUpload(
      {
        workspaceId: 'w',
        key: crypto.randomUUID(),
        receivedAt: 1,
        subject: 'teacher'
      },
      'image/png',
      png
    );
    if (!upload.ok) throw new Error('invalid fixture');
    const writes = await Promise.all([store.create(upload.value), store.create(upload.value)]);
    expect(writes.filter((w) => w.ok)).toHaveLength(1);
    expect(writes.filter((w) => !w.ok)).toEqual([{ ok: false, reason: 'conflict' }]);
    expect((await readdir(directory, { recursive: true })).some((p) => p.endsWith('.tmp'))).toBe(
      false
    );

    const blocked = join(directory, 'file');
    await writeFile(blocked, '');
    const { app } = testServer(localMediaStore(blocked));
    const response = await app.request('/v1/workspaces/w/media', {
      method: 'POST',
      headers: { 'x-test-role': 'teacher', 'content-type': 'image/png' },
      body: png
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false, reason: 'storage' });
  }));

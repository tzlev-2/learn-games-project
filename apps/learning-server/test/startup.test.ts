import { test, expect } from 'bun:test';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { access, workspace } from './contract';

test('local entry point starts on loopback, writes a revision, and serves it after a restart', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'learn-startup-'));
  const headers = {
    authorization: 'Bearer ' + JSON.parse(access)[0].token,
    'content-type': 'application/json'
  };
  try {
    for (const first of [true, false]) {
      const child = Bun.spawn([process.execPath, join(import.meta.dir, '../src/main.ts')], {
        cwd: dir,
        env: { PORT: '0', LG_DB: 'sqlite', LG_ACCESS: access },
        stdout: 'pipe',
        stderr: 'inherit'
      });
      try {
        const { value } = await child.stdout.getReader().read();
        const url = new URL(new TextDecoder().decode(value).trim());
        expect(url.hostname).toBe('127.0.0.1');
        const path = new URL('/v1/workspaces/' + workspace + '/content/start', url);
        if (first) {
          const res = await fetch(path, {
            headers,
            method: 'PUT',
            body: JSON.stringify({
              schemaVersion: 1,
              expectedRevision: 0,
              title: 'Words',
              items: [{ id: 'w', type: 'word', text: 'word' }]
            })
          });
          expect(res.status).toBe(200);
        } else {
          expect(await (await fetch(path, { headers })).json()).toMatchObject({
            value: { revision: 1, title: 'Words' }
          });
        }
      } finally {
        child.kill('SIGTERM');
        await child.exited;
      }
    }
  } finally {
    rmSync(dir, { recursive: true });
  }
}, 15000);

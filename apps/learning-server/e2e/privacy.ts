import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { type } from 'arktype';
import { Database } from 'bun:sqlite';
import { batch as batchSchema, id } from 'learning-platform';
import { sqlite } from 'platform-storage/sqlite';
import { readLearnerExport } from 'learning-platform/privacy';
import { browserEndpoint, type BrowserHandler } from '../src/browser';
import { teacherSite } from '../src/local-sites';
import { connectLocalProduct } from '../src/local-product';
import type { Cleanup } from '../src/local-stores';
import { createTestAuth } from '../test/auth/provider';
import { batch, edition } from '../test/privacy/contract';
import { lang as t, privacyText as p } from '../../teacher-dashboard/src/lib/language';
import { login } from './teacher';
import { teacherApi } from './access';
import { checkLayout, profile } from './fixtures';

// קבלה מקומית ללא חשבון חיצוני, מסד קבוע או בניית משחק.
const dir = await mkdtemp(join(tmpdir(), 'lg-privacy-ui-'));
const close: Cleanup[] = [];
let endpoint: BrowserHandler = () => new Response(null, { status: 503 });
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  development: false,
  fetch: (req) => endpoint(req)
});
try {
  const origin = 'http://localhost:' + server.port;
  const auth = await createTestAuth({
    origin,
    storage: { kind: 'sqlite', file: join(dir, 'teacher.test.sqlite') }
  });
  const services = await connectLocalProduct(
    {
      LG_SQLITE_FILE: join(dir, 'learning.sqlite'),
      LG_IDENTITY_SQLITE_FILE: join(dir, 'identity.sqlite'),
      LG_MEDIA_DIR: join(dir, 'media'),
      LG_DEVICE_LIFETIME_MS: 'until-revoked'
    },
    close,
    auth
  );
  endpoint = browserEndpoint('teacher', origin, { ...services, frontend: teacherSite() });
  const { page, context, errors } = await profile(dir, 'tablet');
  try {
    await login(page, origin, 'owner');
    const api = teacherApi(page);
    const identifier = type({ id });
    const workspace = identifier.assert(
      await api('/v1/workspaces', 'POST', { name: 'Sample', kind: 'personal' })
    );
    const root = '/v1/workspaces/' + workspace.id + '/learners';
    const nickname = 'Demo';
    const learner = identifier.assert(await api(root, 'POST', { nickname }));
    const target = root + '/' + learner.id;
    await api(target + '/content/lesson', 'PUT', edition);
    // היסטוריה בדויה שהתקבלה לפני יומיים במאגר הבדיקה של המורה.
    const db = new Database(join(dir, 'learning.sqlite'));
    try {
      const saved = await sqlite(db).tracking.append(
        { workspaceId: workspace.id, learnerId: learner.id, id: 'old' },
        0,
        {
          schemaVersion: 1,
          subject: 'offline-demo',
          receivedAt: Date.now() - 2 * 86_400_000,
          value: batchSchema.assert(batch)
        }
      );
      assert.ok(saved.ok && saved.value);
    } finally {
      db.close();
    }
    await page.reload();
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await button(t.data).click();
    await button(p.export).waitFor();
    await checkLayout(page, 'privacy-tablet');
    const ready = page.waitForEvent('download');
    await button(p.export).click();
    const downloaded = await ready;
    const saved = readLearnerExport(await Bun.file(await downloaded.path()).json());
    assert.ok(
      saved.ok && saved.value.nickname === nickname && saved.value.assignments.length === 1
    );
    assert.deepEqual(saved.value.sessions[0].events, batch.events);
    await downloaded.delete();
    await page.getByLabel(p.policy, { exact: true }).selectOption({ label: p.limited });
    await page.getByLabel(p.days, { exact: true }).fill('1');
    await button(p.save).click();
    await button(p.cleanup).click();
    await button(p.confirmCleanup).click();
    await page.getByText(p.cleaned(1), { exact: true }).waitFor();
    assert.deepEqual(await api(target + '/sessions'), []);
    assert.deepEqual(await api(target + '/content'), [{ id: 'lesson', revision: 1 }]);
    await page.setViewportSize({ width: 360, height: 800 });
    await checkLayout(page, 'privacy-phone');
    await context.setOffline(true);
    await button(p.erase).click();
    await button(p.confirmErase).click();
    await page.getByText(p.uncertain).waitFor();
    await context.setOffline(false);
    await page.reload();
    await button(t.data).click();
    await button(p.erase).click();
    await button(t.cancel).click();
    assert.equal(identifier.array().assert(await api(root)).length, 1);
    await button(p.erase).click();
    await button(p.confirmErase).click();
    await page.getByLabel(t.nickname, { exact: true }).waitFor();
    assert.deepEqual(await api(root), []);
    assert.deepEqual(errors, []);
    console.log(
      'Teacher tablet and phone, export, retention, cleanup, offline, cancel and erase OK'
    );
  } finally {
    await context.close();
  }
} finally {
  await server.stop(true);
  for (const stop of close.reverse()) await stop();
  await rm(dir, { recursive: true, force: true });
}

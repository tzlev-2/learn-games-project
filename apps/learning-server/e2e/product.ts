import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { serveLocal } from '../src/local-runtime';
import { connectLocalProduct } from '../src/local-product';
import { createTestAuth } from '../test/auth/provider';
import { profile, examples, checkLayout, lostReceipt } from './fixtures';
import {
  beginPairing,
  claimPairing,
  offlineLibrary,
  practice,
  savedLocally,
  synchronize
} from './practice';
import { savedReport, verifyRestrictedAccess, teacherApi } from './access';
import { createLesson, login, approve, assign, edit, report, revoke } from './teacher';
import { contentLanguage, deviceText } from '../../wordys-game/src/lib/services/language';

const files = await examples();
const directory = await mkdtemp(join(tmpdir(), 'lg-lesson-'));
const fault = lostReceipt();
try {
  const site = await serveLocal({
    teacherPort: 0,
    gamePort: 0,
    async connect(origin, close) {
      const auth = await createTestAuth({
        origin,
        storage: { kind: 'sqlite', file: join(directory, 'teacher.test.sqlite') }
      });
      const services = await connectLocalProduct(
        {
          LG_SQLITE_FILE: join(directory, 'learning.sqlite'),
          LG_IDENTITY_SQLITE_FILE: join(directory, 'identity.sqlite'),
          LG_MEDIA_DIR: join(directory, 'media'),
          LG_DEVICE_LIFETIME_MS: 'until-revoked'
        },
        close,
        auth
      );
      return { ...services, api: fault.wrap(services.api) };
    }
  });
  const { teacherOrigin, gameOrigin } = site;
  let tablet: Awaited<ReturnType<typeof profile>> | undefined;
  let desktop: typeof tablet;
  let viewer: typeof tablet;
  try {
    desktop = await profile(directory, 'teacher');
    tablet = await profile(directory, 'tablet');
    const owner = desktop.page;
    await login(owner, teacherOrigin, 'owner');
    const { path, asset } = await createLesson(owner, files);
    const api = teacherApi(owner);
    assert.deepEqual(await api(path + '/sessions'), []);
    console.log('Teacher preview, private uploads and publication OK');
    // תצורת מורשת אמיתית שבה המילה מוסתרת והמשחק מציע כפתור רמז.
    await tablet.page.addInitScript(() => {
      if (!localStorage.getItem('wordys-settings'))
        localStorage.setItem(
          'wordys-settings',
          JSON.stringify({
            schemaVersion: 4,
            wordDisplayMode: 'hidden',
            hintEnabled: true,
            hintDuration: 1500,
            hintCooldown: 0,
            cardRepetitions: 1,
            virtualKeyboardMode: 'full',
            boosterEnabled: false,
            beginnerMode: false,
            errorFeedback: true,
            highlightCurrentChar: true
          })
        );
    });
    const code = await beginPairing(tablet.page, gameOrigin);
    await approve(owner, code);
    await claimPairing(tablet.page);
    await assign(owner);
    await synchronize(tablet.page);
    await checkLayout(tablet.page, 'tablet-collection');
    console.log('Pairing and complete download OK');
    await tablet.context.close();
    assert.deepEqual(tablet.errors, []);
    tablet = await profile(directory, 'tablet', true);
    await tablet.page.clock.setFixedTime(new Date(Date.now() + 365 * 86_400_000));
    await offlineLibrary(tablet.page, gameOrigin);
    await tablet.page.getByText(deviceText.untilRevoked, { exact: true }).waitFor();
    await tablet.page.clock.setFixedTime(new Date());
    await tablet.page.locator('[data-assignment]').click();
    await practice(tablet.page);
    await savedLocally(tablet.page);
    await tablet.context.close();
    assert.deepEqual(tablet.errors, []);
    assert.deepEqual(await api(path + '/sessions'), []);
    console.log('Cold offline practice, hint and correction OK');
    await edit(owner);
    await assign(owner);
    tablet = await profile(directory, 'tablet', true);
    await offlineLibrary(tablet.page, gameOrigin);
    await savedLocally(tablet.page);
    fault.arm();
    await tablet.context.setOffline(false);
    await tablet.page.locator('[data-delivery=offline]').waitFor();
    await tablet.page
      .locator('[data-assignment]')
      .filter({ hasText: deviceText.version + ' 2' })
      .filter({ hasText: '4 ' + deviceText.words })
      .waitFor();
    assert.ok(fault.stats().dropped > 0);
    fault.release();
    await synchronize(tablet.page);
    await tablet.page.getByText(deviceText.sent, { exact: true }).waitFor();
    const stats = fault.stats();
    assert.ok(stats.duplicates >= stats.dropped);
    const meeting = await savedReport(owner, path);
    assert.equal(meeting.value.count, stats.accepted);
    await report(owner);
    console.log('Lost receipt, retry and report for the original version OK', stats);
    viewer = await profile(join(directory, 'visitor'), 'teacher');
    await login(viewer.page, teacherOrigin, 'viewer');
    await verifyRestrictedAccess(owner, viewer.page, path, asset, meeting);
    await revoke(owner);
    await tablet.page.getByText(deviceText.refresh, { exact: true }).click();
    await tablet.page.getByText(deviceText.error.revoked).waitFor();
    await tablet.page.reload();
    await tablet.page.getByRole('heading', { name: contentLanguage.chooseShelf }).waitFor();
    assert.equal(await tablet.page.locator('[data-assignment]').count(), 0);
    assert.deepEqual([...desktop.errors, ...viewer.errors, ...tablet.errors], []);
    console.log('Unrelated teacher, summary-only grant, revocation and reload OK');
  } catch (error) {
    if (process.env.LG_SCREENSHOTS) {
      for (const [name, p] of [
        ['desktop', desktop],
        ['tablet', tablet]
      ] as const) {
        if (p && !p.page.isClosed())
          await p.page
            .screenshot({ path: join(process.env.LG_SCREENSHOTS, 'failure-' + name + '.png') })
            .catch(() => {});
      }
    }
    throw error;
  } finally {
    await Promise.allSettled([desktop, tablet, viewer].map((p) => p?.context.close()));
    await site.shutdown();
  }
} finally {
  await rm(directory, { force: true, recursive: true });
}

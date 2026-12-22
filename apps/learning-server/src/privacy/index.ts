import { Hono, type Context, type Handler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { id, type Scope } from 'learning-platform';
import {
  changeRetention,
  cleanup,
  erase,
  matchesTarget
} from '../../../../packages/learning-platform/src/privacy/lifecycle';
import { committed, Rejection, statuses, teacher, unwrap } from '../identity/support';
import { privacyService, type PrivacyOptions } from './service';

function reject(c: Context, reason: keyof typeof statuses) {
  c.header('Cache-Control', 'private, no-store');
  return c.json({ ok: false, reason }, statuses[reason]);
}

async function body(c: Context): Promise<unknown> {
  if (c.req.header('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
    throw new Rejection('invalid');
  try {
    return await c.req.json<unknown>();
  } catch {
    throw new Rejection('invalid');
  }
}

const limited = bodyLimit({ maxSize: 4096, onError: (c) => reject(c, 'too_large') });
const workspace = '/v1/workspaces/:workspace';
const privacy = workspace + '/learners/:learner/privacy';

/** פעולות רגישות מחייבות בעלות ישירה גם כשיש הרשאת קריאה מלאה. */
export function createPrivacyApi(options: PrivacyOptions) {
  const app = new Hono();
  const service = privacyService(options);
  const { identity } = options;
  app.onError((error, c) => reject(c, error instanceof Rejection ? error.reason : 'storage'));

  function owner(
    handle: (c: Context, scope: Scope, subject: string) => Promise<unknown>,
    active = true
  ): Handler {
    return async (c) => {
      c.header('Cache-Control', 'private, no-store');
      const current = await teacher(c.req.raw, options.identify);
      if (!current) throw new Rejection('unauthorized');
      const { workspace: workspaceId, learner: learnerId = '' } = c.req.param();
      if (!id.allows(workspaceId) || (learnerId !== '' && !id.allows(learnerId)))
        throw new Rejection('invalid');
      const row = unwrap(await identity.get('workspace', workspaceId));
      if (row?.value.created.subject !== current.subject) throw new Rejection('forbidden');
      const scope = { workspaceId, learnerId };
      if (active) await service.learner(scope);
      return c.json({ ok: true, value: await handle(c, scope, current.subject) });
    };
  }

  app.get(
    workspace + '/pending-erasures',
    owner(async (_, scope) => unwrap(await identity.pendingErasures(scope.workspaceId)), false)
  );
  app.get(
    privacy,
    owner((_, scope) => service.overview(scope))
  );
  app.get(
    privacy + '/export',
    owner((_, scope, subject) => service.exportData(scope, subject))
  );
  app.put(
    privacy + '/retention',
    limited,
    owner(async (c, scope) => {
      const input = await body(c);
      if (!changeRetention.allows(input) || !matchesTarget(scope, input))
        throw new Rejection('invalid');
      committed(await identity.setRetention(scope, input.retentionDays));
      return true;
    })
  );
  app.post(
    privacy + '/cleanup',
    limited,
    owner(async (c, scope) => {
      const input = await body(c);
      if (!cleanup.allows(input) || !matchesTarget(scope, input)) throw new Rejection('invalid');
      return service.clean(scope, input);
    })
  );
  app.post(
    privacy + '/erase',
    limited,
    owner(async (c, scope) => {
      const input = await body(c);
      if (!erase.allows(input) || !matchesTarget(scope, input)) throw new Rejection('invalid');
      return service.eraseLearner(scope);
    }, false)
  );
  // קריאת תוכן, דוח או מדיה עלולה להסתיים אחרי שהמחיקה החלה במופע שרת אחר.
  // לפני מסירת גוף מוצלח משכבות ההמשך מוודאים שהתחום עדיין פעיל.
  app.use(`${workspace}/learners/:learner/*`, async (c, next) => {
    const { workspace: workspaceId, learner: learnerId } = c.req.param();
    await next();
    if (!c.res.ok) return;
    const row = unwrap(await identity.get('learner', learnerId));
    if (row?.value.workspaceId !== workspaceId)
      c.res = reject(c, c.req.header('authorization') ? 'unauthorized' : 'forbidden');
  });
  return app;
}

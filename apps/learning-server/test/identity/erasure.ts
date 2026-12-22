import assert from 'node:assert/strict';
import type { Document, IdentityStore, Result } from 'learning-platform/identity';
import { client, type Fetch } from './contract.ts';

function value<T>(result: Result<T>) {
  assert.ok(result.ok, result.ok ? undefined : result.reason);
  return result.value;
}

export async function erasureContract(store: IdentityStore, fetch: Fetch, now: number) {
  const { setup, call, send, owner, guest, invite, acceptPath, pairing, claimPath, bearer } =
    client(fetch);
  const { workspace, students, first, second, a, b } = await setup();
  const other = await setup();
  const workspaceId = String(workspace.id);
  const learnerId = String(a.id);
  const scope = { workspaceId, learnerId };
  const sibling = { workspaceId, learnerId: String(b.id) };
  const wrong = { workspaceId: String(other.workspace.id), learnerId };
  const missing = { ok: false, reason: 'not_found' };
  const learner = value(await store.get('learner', learnerId))!;
  assert.equal(value(await store.retention(scope)), null);
  assert.deepEqual(await store.finishErasure(scope), missing);
  for (const days of [0, -1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])
    assert.deepEqual(await store.setRetention(scope, days), { ok: false, reason: 'invalid' });
  for (const days of [Number.MAX_SAFE_INTEGER, null, 30]) {
    assert.equal(value(await store.setRetention(scope, days)), true);
    assert.equal(value(await store.retention(scope)), days);
  }
  assert.equal(value(await store.setRetention(sibling, 14)), true);
  assert.deepEqual(await store.retention(wrong), missing);
  assert.deepEqual(await store.setRetention(wrong, 30), missing);
  assert.deepEqual(await store.beginErasure(wrong), missing);
  assert.deepEqual(await store.finishErasure(scope), missing);

  const grant = await invite(first, 'typing', now + 60_000);
  await call(acceptPath, guest, 'POST', { token: grant.token });
  const unaccepted = await invite(first, 'events', now + 60_000);
  const invitation = value(await store.get('invitation', unaccepted.id))!;
  const request = await pairing();
  await call(first + '/devices', owner, 'POST', { code: request.code });
  const device = await call<{ deviceId: string; token: string }>(claimPath, null, 'POST', {
    claimToken: request.claimToken
  });
  const auth = bearer(device.token);
  const pending = await pairing();
  const approved = await call<{ id: string }>(first + '/devices', owner, 'POST', {
    code: pending.code
  });
  const pair = value(await store.get('pairing', approved.id))!;
  const stale = await pairing();
  const staleHash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode('code:' + stale.code)
  );
  const codeHash = Array.from(new Uint8Array(staleHash), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  const unapproved = value(await store.pairing('code', codeHash))!;
  const audit = {
    ...wrong,
    id: crypto.randomUUID(),
    entity: 'audit',
    schemaVersion: 1,
    subject: guest,
    at: now,
    action: 'events',
    allowed: false,
    target: 'session'
  } satisfies Document<'audit'>;
  assert.equal(value(await store.write(audit, 0)), true);
  const foreignDeviceAudit = {
    ...audit,
    ...sibling,
    subject: device.deviceId,
    id: crypto.randomUUID()
  };
  assert.equal(value(await store.write(foreignDeviceAudit, 0)), true);
  await call('/v1/device', auth);
  await call(first + '/sessions', guest);
  assert.equal((await call<{ workspaces: unknown[] }>('/v1/me', guest)).workspaces.length, 1);

  const results = await Promise.all([store.beginErasure(scope), store.beginErasure(scope)]);
  assert.deepEqual(results.map(value).sort(), ['pending', 'started']);
  assert.deepEqual(value(await store.pendingErasures(workspaceId)), [learnerId]);
  assert.deepEqual(value(await store.pendingErasures(wrong.workspaceId)), []);
  assert.deepEqual(await store.finishErasure(wrong), missing);

  async function checkBlocked() {
    assert.deepEqual(await store.beginErasure(wrong), missing);
    assert.deepEqual(await store.retention(scope), missing);
    assert.deepEqual(await store.setRetention(scope, 9), missing);
    assert.equal(value(await store.get('learner', learnerId)), null);
    assert.equal(value(await store.get('audit', audit.id)), null);
    assert.equal(value(await store.get('audit', foreignDeviceAudit.id)), null);
    assert.equal(value(await store.get('pairing', device.deviceId)), null);
    assert.equal(value(await store.get('invitation', grant.id)), null);
    assert.equal(value(await store.invitation(invitation.value.tokenHash)), null);
    assert.equal(value(await store.pairing('claim', pair.value.claimHash)), null);
    assert.deepEqual(value(await store.learners(workspaceId, [learnerId])), []);
    assert.deepEqual(value(await store.memberships(guest)), []);
    assert.deepEqual(value(await store.invitations(scope)), []);
    assert.deepEqual(value(await store.devices(scope)), []);
    assert.equal(value(await store.write(learner.value, 0)), false);
    assert.equal(value(await store.write({ ...audit, id: crypto.randomUUID() }, 0)), false);
    assert.equal(
      value(await store.write({ ...audit, ...scope, id: crypto.randomUUID() }, 0)),
      false
    );
    assert.equal(value(await store.write(invitation.value, 0)), false);
    assert.equal(
      value(
        await store.write(
          {
            ...invitation.value,
            accepted: { subject: guest, at: now }
          },
          invitation.revision
        )
      ),
      false
    );
    assert.equal(value(await store.write(pair.value, 0)), false);
    assert.equal(
      value(
        await store.write(
          {
            ...pair.value,
            activation: { at: now, tokenHash: codeHash }
          },
          pair.revision
        )
      ),
      false
    );
    assert.equal(
      value(
        await store.write(
          {
            ...unapproved.value,
            approval: pair.value.approval
          },
          unapproved.revision
        )
      ),
      false
    );
    assert.deepEqual((await call('/v1/me', guest)).workspaces, []);
    assert.deepEqual(
      (await call<{ id: string }[]>(students, owner)).map((row) => row.id),
      [b.id]
    );
    await call(students, guest, 'GET', undefined, 403);
    await call(first + '/devices', owner, 'GET', undefined, 404);
    await call(first + '/invitations', guest, 'GET', undefined, 403);
    await call(first + '/sessions', guest, 'GET', undefined, 403);
    await call(first + '/sessions/session/events', owner, 'GET', undefined, 403);
    await call(first + '/content', owner, 'GET', undefined, 403);
    await call(acceptPath, guest, 'POST', { token: unaccepted.token }, 403);
    await call(claimPath, null, 'POST', { claimToken: pending.claimToken }, 400);
    for (const path of ['/v1/device', first + '/content', first + '/sessions/session/events']) {
      const response = await send(path, auth);
      assert.equal(response.status, 401);
      assert.equal(response.reason, 'unauthorized');
    }
    await call(other.first + '/sessions', owner);
    await call(second + '/devices', owner);
    assert.equal(value(await store.retention(sibling)), 14);
  }

  await checkBlocked();
  assert.equal(value(await store.beginErasure(scope)), 'pending');
  assert.deepEqual(
    (await Promise.all([store.finishErasure(scope), store.finishErasure(scope)])).map(value),
    [true, true]
  );
  assert.equal(value(await store.beginErasure(scope)), 'done');
  assert.equal(value(await store.finishErasure(scope)), true);
  assert.deepEqual(value(await store.pendingErasures(workspaceId)), []);
  await checkBlocked();
  return { scope, deviceId: device.deviceId };
}

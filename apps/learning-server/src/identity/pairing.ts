import { type } from 'arktype';
import type { Scope } from 'learning-platform';
import { paired, time, type IdentityStore } from 'learning-platform/identity';
import {
  committed,
  hash,
  instant,
  Rejection,
  secret,
  token,
  unwrap,
  type IdentityOptions
} from './support';

const lifetime = 5 * 60_000;
const empty = type({ '+': 'reject' });
const codeRequest = type({ '+': 'reject', code: type(/^\d{8}$/) });
const claimRequest = type({ '+': 'reject', claimToken: token });

function code() {
  // 42 כפולות מלאות של 10 בחזקת 8 בתוך תחום המספרים של 32 סיביות.
  let n: number;
  do n = crypto.getRandomValues(new Uint32Array(1))[0];
  while (n >= 4_200_000_000);
  return String(n % 100_000_000).padStart(8, '0');
}

// מונה מתמיד משותף לכל מופעי השרת. גם בתחרות, בלי כתיבה מוצלחת אין בדיקת קוד.
async function attempt(
  store: IdentityStore,
  id: string,
  at: number,
  max: number,
  duration: number
) {
  for (let retry = 0; retry < 8; retry++) {
    const row = unwrap(await store.get('attempts', id));
    const previous = row && row.value.until > at ? row.value : null;
    if (previous && previous.count >= max) break;
    if (
      unwrap(
        await store.write(
          {
            schemaVersion: 1,
            entity: 'attempts',
            id,
            count: (previous?.count ?? 0) + 1,
            until: previous?.until ?? at + duration
          },
          row?.revision ?? 0
        )
      )
    )
      return;
  }
  throw new Rejection('rate_limited');
}

export function pairingService({ store, now, deviceLifetimeMs }: IdentityOptions) {
  async function start(input: unknown) {
    if (!empty.allows(input) || Array.isArray(input)) throw new Rejection('invalid');
    const createdAt = instant(now);
    await attempt(store, 'start', createdAt, 60, 60_000);
    unwrap(await store.expirePending(createdAt));
    const expiresAt = createdAt + lifetime;
    for (let retry = 0; retry < 3; retry++) {
      const claimToken = secret();
      const digits = code();
      if (
        unwrap(
          await store.write(
            {
              schemaVersion: 2,
              entity: 'pairing',
              id: crypto.randomUUID(),
              createdAt,
              claimExpiresAt: expiresAt,
              codeHash: await hash('code', digits),
              claimHash: await hash('claim', claimToken),
              approval: null,
              activation: null,
              revoked: null
            },
            0
          )
        )
      )
        return { code: digits, claimToken, expiresAt };
    }
    throw new Rejection('conflict');
  }

  async function approve(scope: Scope, subject: string, input: unknown) {
    await attempt(store, 'approve:' + (await hash('attempts', subject)), instant(now), 5, lifetime);
    if (!codeRequest.allows(input)) throw new Rejection('invalid');
    const row = unwrap(await store.pairing('code', await hash('code', input.code)));
    const at = instant(now);
    if (!row || row.value.approval || row.value.createdAt > at || at >= row.value.claimExpiresAt)
      throw new Rejection('invalid');
    const expiresAt = deviceLifetimeMs === null ? null : at + deviceLifetimeMs;
    if (expiresAt !== null && !time.allows(expiresAt)) throw new Rejection('configuration');
    committed(
      await store.write(
        { ...row.value, approval: { ...scope, at, subject, expiresAt } },
        row.revision
      )
    );
    return { id: row.value.id, expiresAt };
  }

  async function claim(input: unknown) {
    if (!claimRequest.allows(input)) throw new Rejection('invalid');
    const row = unwrap(await store.pairing('claim', await hash('claim', input.claimToken)));
    const at = instant(now);
    if (
      !row ||
      row.value.activation ||
      row.value.revoked ||
      row.value.createdAt > at ||
      at >= row.value.claimExpiresAt
    ) {
      await attempt(store, 'invalid-claim', at, 120, 60_000);
      throw new Rejection('invalid');
    }
    if (!row.value.approval) throw new Rejection('pending');
    const { workspaceId, learnerId, expiresAt } = row.value.approval;
    const learner = unwrap(await store.get('learner', learnerId))?.value;
    if (!learner || learner.workspaceId !== workspaceId) throw new Rejection('corrupt');
    const token = secret();
    const tokenHash = await hash('device', token);
    const claimedAt = instant(now);
    if (!paired(row.value, claimedAt)) throw new Rejection('invalid');
    committed(
      await store.write({ ...row.value, activation: { at: claimedAt, tokenHash } }, row.revision)
    );
    return {
      deviceId: row.value.id,
      workspaceId,
      learnerId,
      nickname: learner.nickname,
      expiresAt,
      token
    };
  }

  async function list(scope: Scope) {
    const rows = unwrap(await store.devices(scope));
    const at = instant(now);
    return rows.flatMap((row) => {
      const approval = paired(row, at);
      if (!approval) return [];
      const pending = row.activation ? {} : { claimExpiresAt: row.claimExpiresAt };
      return [{ id: row.id, expiresAt: approval.expiresAt, ...pending }];
    });
  }

  async function revoke(scope: Scope, subject: string, id: string) {
    const row = unwrap(await store.get('pairing', id));
    if (
      !row ||
      row.value.revoked ||
      row.value.approval?.workspaceId !== scope.workspaceId ||
      row.value.approval.learnerId !== scope.learnerId
    )
      throw new Rejection('not_found');
    committed(
      await store.write({ ...row.value, revoked: { subject, at: instant(now) } }, row.revision)
    );
    return true;
  }
  return { start, approve, claim, list, revoke };
}

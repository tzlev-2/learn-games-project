import { type } from 'arktype';
import type { Scope } from 'learning-platform';
import { paired, time } from 'learning-platform/identity';
import { attempt, daily, limits } from './limits';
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
const linkLifetime = 60 * 60_000;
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

export function pairingService({ store, now, deviceLifetimeMs }: IdentityOptions) {
  async function start(input: unknown) {
    if (!empty.allows(input) || Array.isArray(input)) throw new Rejection('invalid');
    const createdAt = instant(now);
    await attempt(store, 'start', createdAt, limits.pairingsPerMinute, 60_000);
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

  /** קישור למכשיר הוא צימוד שאושר מראש. המימוש, הביטול והתוקף זהים לצימוד בקוד. */
  async function link(scope: Scope, subject: string, input: unknown) {
    if (!empty.allows(input) || Array.isArray(input)) throw new Rejection('invalid');
    const at = instant(now);
    await daily(store, 'links', subject, at);
    const expiresAt = deviceLifetimeMs === null ? null : at + deviceLifetimeMs;
    if (expiresAt !== null && !time.allows(expiresAt)) throw new Rejection('configuration');
    const claimToken = secret();
    const id = crypto.randomUUID();
    const claimExpiresAt = at + linkLifetime;
    committed(
      await store.write(
        {
          schemaVersion: 2,
          entity: 'pairing',
          id,
          createdAt: at,
          claimExpiresAt,
          // אין קוד להקלדה. הערך האקראי אינו נמסר לאיש.
          codeHash: await hash('code', secret()),
          claimHash: await hash('claim', claimToken),
          approval: { ...scope, at, subject, expiresAt },
          activation: null,
          revoked: null
        },
        0
      )
    );
    return { id, claimToken, expiresAt: claimExpiresAt };
  }

  async function claimable(input: unknown) {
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
    return { row, learner, workspaceId, learnerId, expiresAt };
  }

  /** מוצג לפני החיבור, כדי לוודא שהמכשיר מתחבר לתלמיד הנכון. אינו מממש את הקישור. */
  async function preview(input: unknown) {
    const { row, learner } = await claimable(input);
    if (!paired(row.value, instant(now))) throw new Rejection('invalid');
    return { nickname: learner.nickname, expiresAt: row.value.claimExpiresAt };
  }

  async function claim(input: unknown) {
    const { row, learner, workspaceId, learnerId, expiresAt } = await claimable(input);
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
  return { start, approve, link, preview, claim, list, revoke };
}

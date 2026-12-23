import { type } from 'arktype';
import { ok, fail, pin, id, type Resource, type Result, type Pin } from 'learning-platform';
import { claim, device } from './schemas/connection-v2';
import { grantActive } from './model';
import { challenge, edition, offer, receipt } from './schemas/v1';
import type { Challenge, Collection, Device, Envelope, Grant, Offer } from './model';

export type PairingResult = Result<Grant> | { ok: false; reason: 'pending' };
type Call<T> = Promise<Result<T>>;
export interface DeviceApi {
  start(signal: AbortSignal): Call<Challenge>;
  preview(claimToken: string, signal: AbortSignal): Call<Offer>;
  claim(code: Challenge, signal: AbortSignal): Promise<PairingResult>;
  verify(grant: Grant, signal: AbortSignal): Call<Device>;
}
export interface ContentApi {
  list(grant: Grant, signal: AbortSignal, after?: string): Call<Pin[]>;
  read(grant: Grant, signal: AbortSignal, content: Pin): Call<Collection['data']>;
  fetchAsset(grant: Grant, signal: AbortSignal, content: Pin, ref: Resource): Call<Blob>;
}
export interface TrackingApi {
  send(grant: Grant, signal: AbortSignal, row: Envelope): Call<typeof receipt.infer>;
}
const response = type({ ok: 'true', value: 'unknown' });
const error = type({ ok: 'false', reason: 'string', 'nextSequence?': 'number.integer > 0' });
const list = pin.array().atMostLength(100);
const path = (grant: Grant) =>
  '/v1/workspaces/' +
  encodeURIComponent(grant.workspaceId) +
  '/learners/' +
  encodeURIComponent(grant.learnerId);

/** מכשיר בלבד, ללא עוגיית מורה, הפניות או מטמון HTTP. */
export function createHttpApi(
  fetcher: typeof fetch = fetch,
  now = Date.now
): DeviceApi & ContentApi & TrackingApi {
  async function request(url: string, signal: AbortSignal, grant?: Grant, body?: unknown) {
    if (signal.aborted || (grant && !grantActive(grant, now()))) return fail('forbidden');
    try {
      const result = await fetcher(url, {
        method: body === undefined ? 'GET' : 'POST',
        signal,
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        headers: {
          ...(grant && { Authorization: 'Bearer ' + grant.token }),
          ...(body !== undefined && { 'Content-Type': 'application/json' })
        },
        body: JSON.stringify(body)
      });
      // רק שלילת ההרשאה למכשיר מצדיקה פינוי של כל הצימוד. ייתכן שמפגש יחיד נחסם.
      if (result.status === 401 || (url === '/v1/device' && result.status === 403))
        return fail('forbidden');
      return ok(result);
    } catch {
      return fail('storage');
    }
  }

  async function json<T>(
    schema: { allows(raw: unknown): raw is T },
    ...args: Parameters<typeof request>
  ): Call<T> {
    const reply = await request(...args);
    if (!reply.ok) return reply;
    const raw: unknown = await reply.value.json().catch(() => null);
    if (reply.value.ok && response.allows(raw) && schema.allows(raw.value)) return ok(raw.value);
    if (reply.value.status === 403 && error.allows(raw) && raw.reason === 'forbidden')
      return fail('unsupported');
    if (reply.value.status === 409 && error.allows(raw)) {
      if (raw.reason === 'gap' || raw.reason === 'conflict')
        return fail(raw.reason, raw.nextSequence);
    }
    return fail(reply.value.status >= 500 ? 'storage' : 'invalid');
  }

  return {
    start: (signal) => json(challenge, '/v1/pairings', signal, undefined, {}),
    preview: (claimToken, signal) =>
      json(offer, '/v1/pairings/preview', signal, undefined, { claimToken }),
    async claim(code, signal) {
      if (code.expiresAt <= now()) return fail('forbidden');
      const reply = await request('/v1/pairings/claim', signal, undefined, {
        claimToken: code.claimToken
      });
      if (!reply.ok) return reply;
      const raw: unknown = await reply.value.json().catch(() => null);
      if (reply.value.status === 409 && error.allows(raw) && raw.reason === 'pending')
        return { ok: false, reason: 'pending' };
      if (reply.value.ok && response.allows(raw) && claim.allows(raw.value)) return ok(raw.value);
      return fail('invalid');
    },
    verify: (grant, signal) => json(device, '/v1/device', signal, grant),
    list: (grant, signal, after) =>
      json(
        list,
        path(grant) + '/content' + (after ? '?after=' + encodeURIComponent(after) : ''),
        signal,
        grant
      ),
    read: (grant, signal, content) =>
      json(
        edition,
        path(grant) +
          '/content/' +
          encodeURIComponent(content.id) +
          '?revision=' +
          content.revision,
        signal,
        grant
      ),
    async fetchAsset(grant, signal, content, ref) {
      if (ref.provider !== 'private' || !id.allows(ref.key)) return fail('unsupported');
      const query = new URLSearchParams({
        contentId: content.id,
        revision: String(content.revision)
      });
      const url =
        path(grant) +
        '/media/' +
        encodeURIComponent(ref.key) +
        '/' +
        encodeURIComponent(ref.version) +
        '?' +
        query;
      const reply = await request(url, signal, grant);
      if (!reply.ok) return reply;
      if (!reply.value.ok || reply.value.status !== 200) return fail('invalid');
      try {
        return ok(await reply.value.blob());
      } catch {
        return fail('storage');
      }
    },
    send: (grant, signal, row) =>
      json(
        receipt,
        path(grant) + '/sessions/' + encodeURIComponent(row.session) + '/events',
        signal,
        grant,
        row.value
      )
  };
}

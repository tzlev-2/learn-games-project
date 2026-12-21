import { type } from 'arktype';
import { id, email, time, type Result, type IdentityStore } from 'learning-platform/identity';

const user = type({ '+': 'reject', subject: id, email });
export type User = typeof user.infer;
export interface IdentityOptions {
  store: IdentityStore;
  identify(request: Request): Promise<User | null>;
  now(): number;
  deviceLifetimeMs: number | null;
}

export const statuses = {
  invalid: 400,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  pending: 409,
  unauthorized: 401,
  too_large: 413,
  rate_limited: 429,
  corrupt: 500,
  future: 409,
  unsupported: 422,
  storage: 503,
  configuration: 503,
  gap: 409
} as const;

// יציאה מוקדמת בתוך מעטפת HTTP. מתרגמים חזרה לתוצאה ללא פרטים מהמסד.
export class Rejection extends Error {
  constructor(readonly reason: keyof typeof statuses) {
    super(reason);
  }
}

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Rejection(result.reason);
  return result.value;
}
export function committed(result: Result<boolean>) {
  if (!unwrap(result)) throw new Rejection('conflict');
}

export function instant(now: () => number) {
  const at = now();
  if (!time.allows(at)) throw new Rejection('configuration');
  return at;
}

export async function teacher(request: Request, identify: IdentityOptions['identify']) {
  if (request.headers.has('authorization')) return null;
  const candidate = await identify(request);
  return user.allows(candidate) ? candidate : null;
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
export const token = type(/^[0-9a-f]{64}$/);
export const secret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export async function hash(
  purpose: 'device' | 'code' | 'claim' | 'invitation' | 'attempts',
  value: string
) {
  const bytes = new TextEncoder().encode(purpose + ':' + value);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
}

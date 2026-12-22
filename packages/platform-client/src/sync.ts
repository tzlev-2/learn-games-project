import { fail, ok, type Pin, type Result } from 'learning-platform';
import {
  grantActive,
  sameTarget,
  target,
  type Collection,
  type Game,
  type Grant,
  type Library
} from './model';
import type { DeviceStore } from './storage';
import type { ContentApi, DeviceApi, TrackingApi } from './transport';
import { records } from './migrations';

export interface Transfer {
  grant: Grant;
  signal: AbortSignal;
  store: DeviceStore;
  identity: DeviceApi;
  now?: () => number;
}

export async function verify({ grant, signal, identity, now = Date.now }: Transfer) {
  if (signal.aborted || !grantActive(grant, now())) return fail('forbidden');
  const result = await identity.verify(grant, signal);
  if (!result.ok) return result;
  return sameTarget(grant, result.value) && grant.expiresAt === result.value.expiresAt
    ? ok(true)
    : fail('forbidden');
}

/** הורדת גרסאות מלאות בלבד, עם שיוך המדיה למקור הפרטי שאישר אותה. */
export async function download(
  transfer: Transfer,
  source: ContentApi,
  playable: (blob: Blob, kind: 'image' | 'audio') => Promise<boolean>
): Promise<Result<Library>> {
  const { grant, signal, store } = transfer;
  const permitted = await verify(transfer);
  if (!permitted.ok) return permitted;
  const cache = await store.cache(grant);
  if (!cache.ok) return cache;
  const pins = new Map<string, Pin>();
  let after: string | undefined;
  for (;;) {
    const page = await source.list(grant, signal, after);
    if (!page.ok) return page;
    for (const entry of page.value) {
      if (pins.has(entry.id)) return fail('invalid');
      pins.set(entry.id, entry);
      after = entry.id;
    }
    if (page.value.length < 100) break;
  }
  const collections: Collection[] = [];
  let changed = pins.size !== cache.value?.collections.length;
  for (const content of pins.values()) {
    if (signal.aborted) return fail('forbidden');
    const previous = cache.value?.collections.find((c) => c.id === content.id);
    if (previous?.data.revision === content.revision) {
      collections.push(previous);
      continue;
    }
    changed = true;
    const result = await source.read(grant, signal, content);
    if (!result.ok) return result;
    if (result.value.revision !== content.revision) return fail('invalid');
    const assets: Collection['assets'] = [];
    for (const item of result.value.items) {
      for (const kind of ['image', 'audio'] as const) {
        const ref = kind === 'image' ? item.type === 'word' && item.image : item.audio;
        if (!ref) continue;
        const file = await source.fetchAsset(grant, signal, content, ref);
        if (!file.ok) return file;
        if (signal.aborted || !(await playable(file.value, kind))) return fail('invalid');
        assets.push({ itemId: item.id, kind, blob: file.value, size: file.value.size });
      }
    }
    collections.push({ id: content.id, data: result.value, assets });
  }
  if (!changed && cache.value) return ok(cache.value);
  const next = records.library.read({ schemaVersion: 1, ...target(grant), collections });
  if (!next.ok || signal.aborted) return fail('invalid');
  const saved = await store.cache(grant, next.value);
  return saved.ok ? next : saved;
}

/** משאירים את האצווה המקורית בכל כשל, כולל אישור שאבד או שאינו תואם. */
export async function deliver(
  transfer: Transfer & { game: Game; revision: number },
  destination: TrackingApi
): Promise<Result<number> | { ok: false; reason: 'changed' | 'local' }> {
  const { grant, signal, store, game, revision } = transfer;
  const permitted = await verify(transfer);
  if (!permitted.ok) return permitted;
  let sent = 0;
  let blocked: string | undefined;
  let refusal: Result<never> | undefined;
  while (!signal.aborted) {
    const next = await store.first(grant, game, revision, blocked);
    // כיבוי מעקב בלשונית אחרת אינו ביטול צימוד בשרת.
    if (!next.ok && next.reason === 'storage') return { ok: false, reason: 'local' };
    if (!next.ok) return next.reason === 'forbidden' ? { ok: false, reason: 'changed' } : next;
    if (!next.value) return refusal ?? ok(sent);
    if (signal.aborted) return { ok: false, reason: 'changed' };
    const answer = await destination.send(grant, signal, next.value);
    if (!answer.ok && ['unsupported', 'conflict', 'gap', 'invalid'].includes(answer.reason)) {
      refusal ??= answer;
      // אין אישור למחיקת הדיווח. ממשיכים למפגש הבא בלי לדלג על אירוע בתוך מפגש.
      blocked = next.value.session;
      continue;
    }
    if (!answer.ok) return answer;
    if (signal.aborted) return fail('forbidden');
    const saved = await store.confirm(grant, next.value, answer.value, game);
    if (!saved.ok && saved.reason === 'storage') return { ok: false, reason: 'local' };
    if (!saved.ok) return saved;
    if (saved.value) sent += next.value.value.events.length;
  }
  return fail('forbidden');
}

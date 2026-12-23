import type {} from 'svelte';
import type { LearningEvent } from 'learning-core';
import type { Result } from 'learning-platform';
import { createDeviceStore, type DeviceStore } from './storage';
import { createHttpApi, type DeviceApi, type TrackingApi } from './transport';
import { deliver, verify, type Transfer } from './sync';
import {
  accepts,
  connectionFor,
  grantActive,
  letters,
  sameGrant,
  type Activity,
  type Challenge,
  type Connection,
  type Game,
  type Grant
} from './model';

interface Providers {
  identity: DeviceApi;
  tracking: TrackingApi;
  store: DeviceStore;
}
interface Options extends Providers {
  game: Game;
  profile?: () => string;
  clear?: () => void;
  update?: (transfer: Transfer) => Promise<Result<unknown>>;
}

type Issue = 'pair' | 'waiting' | 'expired' | 'revoked' | 'storage' | null;
type Sink = (events: readonly LearningEvent[]) => Promise<boolean>;

/** בעלות על הצימוד משותפת למקור הדפדפן. הבחירה, מצב המסירה והתור נפרדים לכל משחק. */
export function createGameDevice({
  game,
  identity,
  tracking,
  store,
  clear,
  profile,
  update = verify
}: Options) {
  let current = $state.raw<Connection | null>(null);
  let challenge = $state.raw<Challenge | null>(null);
  let offer = $state<string | null>(null);
  let issue = $state<Issue>(null);
  let download = $state<'idle' | 'loading' | 'offline' | 'failed' | 'ready'>('idle');
  let delivery = $state<'idle' | 'sending' | 'offline' | 'failed' | 'gap' | 'conflict'>('idle');
  let pending = $state(0);
  let writing = $state(0);
  let busy = $state(false);
  let loaded = $state(false);
  let shellReady = $state(false);
  let controller = new AbortController();
  let channel: BroadcastChannel | undefined;
  let timer: ReturnType<typeof setTimeout>;
  let retry: ReturnType<typeof setTimeout>;
  let queued = false;
  let cleanup: Grant | undefined;

  function reset() {
    controller.abort();
    controller = new AbortController();
    clearTimeout(timer);
    clearTimeout(retry);
    clear?.();
    current = challenge = null;
    offer = issue = null;
    download = delivery = 'idle';
    busy = queued = false;
    writing = pending = 0;
    return controller.signal;
  }

  async function disconnect(reason: Issue = null) {
    const previous = current?.grant ?? cleanup;
    const signal = reset();
    issue = reason;
    if (!previous) return;
    busy = true;
    cleanup = previous;
    const removed = await store.choose(previous, null);
    if (signal.aborted) return;
    busy = false;
    if (!removed.ok && removed.reason !== 'conflict') {
      // גם אם פינוי המידע נכשל, אין לפתוח את הצימוד החסום מחדש.
      issue = 'storage';
      return;
    }
    cleanup = undefined;
    if (removed.ok) channel?.postMessage(reason === 'revoked' ? 'revoked' : 'changed');
    else await restore();
  }

  function scheduleExpiry(deadline: number) {
    clearTimeout(timer);
    const remaining = deadline - Date.now();
    if (remaining <= 0) void disconnect('expired');
    else timer = setTimeout(() => scheduleExpiry(deadline), Math.min(remaining, 2147483647));
  }

  async function count(grant: Grant, signal: AbortSignal) {
    const result = await store.count(grant, game);
    if (signal.aborted) return;
    if (result.ok) pending = result.value;
    else if (result.reason === 'forbidden') await restore(false);
    else issue = 'storage';
  }

  async function sync() {
    if (!current?.tracking[game].enabled) return;
    if (delivery === 'sending') {
      queued = true;
      return;
    }
    const { grant } = current;
    if (!grantActive(grant, Date.now())) return disconnect('expired');
    if (!navigator.onLine) {
      delivery = 'offline';
      return;
    }
    const { signal } = controller;
    const revision = current.tracking[game].revision;
    delivery = 'sending';
    // בלי נעילה משותפת שתי לשוניות עשויות לשלוח אותה אצווה לפני הגעת האישור.
    // בדפדפן ללא Web Locks האישור האידמפוטנטי בשרת והעסקה המקומית עדיין מגינים מכפל ספירה.
    const send = () => deliver({ identity, store, grant, signal, game, revision }, tracking);
    const result = navigator.locks
      ? await navigator.locks
          .request('learn-games-delivery-' + game, { signal }, send)
          .catch(() => ({ ok: false, reason: 'local' }) as const)
      : await send();
    if (signal.aborted) return;
    if (!result.ok && result.reason === 'forbidden') return disconnect('revoked');
    if (!result.ok && result.reason === 'changed') return restore(false);
    if (!result.ok && result.reason === 'local') issue = 'storage';
    await count(grant, signal);
    if (signal.aborted) return;
    channel?.postMessage('queue:' + game);
    delivery = result.ok
      ? 'idle'
      : result.reason === 'gap' || result.reason === 'conflict'
        ? result.reason
        : result.reason === 'storage'
          ? 'offline'
          : 'failed';
    if (queued) {
      queued = false;
      if (result.ok) void sync();
    }
  }

  async function refreshCurrent() {
    if (!current || download === 'loading') return;
    const { grant } = current;
    const { signal } = controller;
    if (!grantActive(grant, Date.now())) return disconnect('expired');
    download = 'loading';
    await count(grant, signal);
    if (signal.aborted) return;
    if (pending) void sync();
    // גם כשהדיווח כבוי בודקים אם הגישה עוד בתוקף.
    const result = await update({ identity, store, grant, signal });
    if (signal.aborted) return;
    if (!result.ok && result.reason === 'forbidden') return disconnect('revoked');
    download = result.ok ? 'ready' : result.reason === 'storage' ? 'offline' : 'failed';
  }

  // לא מאפסים מפגש פעיל בעקבות רענון, שינוי בדיווח של משחק אחר או הודעה כפולה.
  async function restore(refresh = true, revoked = false) {
    if (cleanup) {
      if (!busy) await disconnect('revoked');
      return;
    }
    const { signal } = controller;
    const result = await store.active();
    if (signal.aborted) return;
    loaded = true;
    if (!result.ok) {
      reset();
      issue = 'storage';
      return;
    }
    const next = result.value;
    if (!next) {
      if (current) reset();
      if (revoked && !challenge) issue = 'revoked';
      return;
    }
    if (
      !current ||
      !sameGrant(current.grant, next.grant) ||
      current.tracking[game].revision !== next.tracking[game].revision ||
      current.tracking[game].enabled !== next.tracking[game].enabled
    ) {
      reset();
      current = next;
      if (next.grant.expiresAt !== null) scheduleExpiry(next.grant.expiresAt);
      await refreshCurrent();
    } else if (refresh) await refreshCurrent();
  }

  function otherProfile() {
    return !!profile && !!current?.tracking[game].enabled && profile() !== current.letterProfile;
  }

  async function setTracking(enabled: boolean) {
    if (!current || busy || (enabled && profile && !profile())) return;
    if (current.tracking[game].enabled === enabled && !otherProfile()) return;
    busy = true;
    const { signal } = controller;
    const saved = await store.setTracking(
      current.grant,
      game,
      current.tracking[game].revision,
      enabled,
      profile?.() ?? null
    );
    if (signal.aborted) return;
    busy = false;
    if (saved.ok) channel?.postMessage('changed');
    else if (saved.reason !== 'conflict' && saved.reason !== 'forbidden') issue = 'storage';
    await restore(false);
  }

  async function pair() {
    if (current || busy || !loaded || cleanup) return;
    const signal = reset();
    busy = true;
    const result = await identity.start(signal);
    if (signal.aborted) return;
    busy = false;
    if (!result.ok) {
      issue = 'pair';
      return;
    }
    challenge = result.value;
    scheduleExpiry(challenge.expiresAt);
  }

  /** פתיחת קישור מהמורה. החיבור עצמו מחכה ללחיצה, אחרי הצגת שם התלמיד. */
  async function open(claimToken: string) {
    if (current || busy || !loaded || cleanup) return;
    const signal = reset();
    busy = true;
    const result = await identity.preview(claimToken, signal);
    if (signal.aborted) return;
    busy = false;
    if (!result.ok) {
      issue = result.reason === 'storage' ? 'pair' : 'expired';
      return;
    }
    const { nickname, expiresAt } = result.value;
    offer = nickname;
    challenge = { code: '', claimToken, expiresAt };
    scheduleExpiry(expiresAt);
  }

  async function claim() {
    if (!challenge || busy) return;
    const { signal } = controller;
    busy = true;
    const result = await identity.claim(challenge, signal);
    if (signal.aborted) return;
    if (!result.ok) {
      busy = false;
      issue = result.reason === 'pending' ? 'waiting' : 'pair';
      return;
    }
    clearTimeout(timer);
    challenge = null;
    const saved = await store.choose(null, connectionFor(result.value));
    if (signal.aborted) return;
    busy = false;
    if (saved.ok) {
      channel?.postMessage('changed');
      if (result.value.expiresAt === null) void navigator.storage?.persist?.().catch(() => false);
    } else if (saved.reason !== 'conflict') issue = 'storage';
    await restore(false);
  }

  function access() {
    if (!current || !grantActive(current.grant, Date.now())) return;
    const { signal } = controller;
    const { grant } = current;
    return () => !signal.aborted && grantActive(grant, Date.now());
  }

  function capture(activity: Activity): Sink | undefined {
    const allowed = access();
    if (!allowed || busy || !current?.tracking[game].enabled || !accepts(game, activity) || otherProfile())
      return;
    const { grant } = current;
    const { revision } = current.tracking[game];
    const { signal } = controller;
    return async (events) => {
      if (!allowed() || otherProfile()) return false;
      writing++;
      const saved = await store.append(grant, activity, events, revision);
      if (signal.aborted) return false;
      if (!saved.ok) {
        writing--;
        if (saved.reason === 'forbidden') await restore(false);
        else issue = 'storage';
        return false;
      }
      await count(grant, signal);
      if (signal.aborted) return true;
      writing--;
      channel?.postMessage('queue:' + game);
      clearTimeout(retry);
      retry = setTimeout(() => void sync(), 250);
      return true;
    };
  }

  function connect() {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('wordys-device');
      channel.onmessage = ({ data }) => {
        if (data === 'changed' || data === 'revoked') void restore(false, data === 'revoked');
        if (data === 'queue:' + game && current) void count(current.grant, controller.signal);
      };
    }
    let mounted = true;
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(() => {
        if (mounted) shellReady = true;
      });
    }
    void restore();
    // אחסון דפדפן שאינו עונה לא ישאיר את המשחק מול מסך ריק.
    const giveUp = setTimeout(() => (loaded = true), 5000);
    function resume() {
      if (!document.hidden) void restore();
    }
    function offline() {
      if (current) download = 'offline';
    }
    window.addEventListener('online', resume);
    window.addEventListener('offline', offline);
    window.addEventListener('pageshow', resume);
    document.addEventListener('visibilitychange', resume);
    const poll = setInterval(resume, 30000);
    return () => {
      mounted = false;
      reset();
      loaded = shellReady = false;
      channel?.close();
      channel = undefined;
      clearInterval(poll);
      clearTimeout(giveUp);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', offline);
      window.removeEventListener('pageshow', resume);
      document.removeEventListener('visibilitychange', resume);
      void store.close();
    };
  }

  const status = {
    get loaded() {
      return loaded;
    },
    get connected() {
      return !!current;
    },
    get nickname() {
      return current?.grant.nickname;
    },
    get tracking() {
      return !!current?.tracking[game].enabled && !otherProfile();
    },
    get otherProfile() {
      return otherProfile();
    },
    get code() {
      return challenge?.code;
    },
    get offer() {
      return offer;
    },
    get expiresAt() {
      return challenge?.expiresAt ?? current?.grant.expiresAt;
    },
    get issue() {
      return issue;
    },
    get download() {
      return download;
    },
    get delivery() {
      return delivery;
    },
    get busy() {
      return busy || !loaded;
    },
    get writing() {
      return writing;
    },
    get pending() {
      return pending;
    },
    get shellReady() {
      return shellReady;
    },
    setTracking,
    disconnect: () => disconnect(),
    refresh: () => restore(),
    pair,
    open,
    claim
  };
  return { status, access, capture, connect };
}

/** תרגול האותיות אינו מוריד ספריית מילים ואינו מצמיד גרסת תוכן. */
export function createLetterDevice(profile?: () => string) {
  const api = createHttpApi();
  const client = createGameDevice({
    game: letters.gameId,
    profile,
    store: createDeviceStore(),
    identity: api,
    tracking: api
  });
  return Object.assign(client.status, {
    connect: client.connect,
    capture: () => client.capture(letters)
  });
}

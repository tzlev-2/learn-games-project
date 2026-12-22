import type { LearningEvent } from 'learning-core';
import { fail, ok, fromTracker, type Result } from 'learning-platform';
import { records } from './migrations';
import {
  accepts,
  grantActive,
  sameActivity,
  sameGrant,
  sameTarget,
  target,
  type Activity,
  type Connection,
  type Cursor,
  type Envelope,
  type Game,
  type Grant,
  type Library,
  type Target
} from './model';
import { receipt } from './schemas/v1';

const stores = ['connection', 'library', 'cursor', 'envelope'] as const;
type Store = (typeof stores)[number];
const key = (t: Target) => [t.workspaceId, t.learnerId, t.deviceId];
const active = 'active';
const range = (prefix: IDBValidKey[]) => IDBKeyRange.bound(prefix, [...prefix, []], false, true);
// מזהי מפגש הם מחרוזות. מפתח מספרי לפני המפגש מבודד את האותיות מהתור הקיים.
const queueKey = (grant: Grant, game: Game) =>
  game === 'wordys-game' ? key(grant) : [...key(grant), 0];
function queueRange(grant: Grant, game: Game, after?: string) {
  const prefix = queueKey(grant, game);
  const lower = after ? [...prefix, after, []] : [...prefix, ''];
  return IDBKeyRange.bound(lower, [...prefix, []], false, true);
}

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

// אין למחוק או לאתחל רשומה שנכשלת בפענוח, גם אם ערכה undefined.
async function read<T>(
  store: IDBObjectStore,
  id: IDBValidKey,
  schema: { read(raw: unknown): Result<T> }
): Promise<Result<T | null>> {
  const values: unknown[] = await request(store.getAll(id, 1));
  return values.length ? schema.read(values[0]) : ok(null);
}

function open(name: string) {
  const operation = indexedDB.open(name, 1);
  operation.onupgradeneeded = ({ oldVersion }) => {
    if (oldVersion < 1) for (const store of stores) operation.result.createObjectStore(store);
  };
  return request(operation);
}

export type DeviceStore = ReturnType<typeof createDeviceStore>;

/** פעולת רשת תמיד מחוץ לעסקה. הצלחה מוחזרת אחרי commit בלבד. */
export function createDeviceStore(name = 'learn-games-device', now = Date.now) {
  let db: Promise<IDBDatabase> | undefined;
  async function transact<T>(
    mode: IDBTransactionMode,
    names: Store[],
    work: (tx: IDBTransaction, connection: Connection | null) => Promise<Result<T>>
  ): Promise<Result<T>> {
    try {
      db ??= open(name);
      const database = await db;
      database.onversionchange = () => {
        database.close();
        db = undefined;
      };
      const tx = database.transaction(['connection', ...names], mode);
      const done = new Promise<boolean>((resolve) => {
        tx.oncomplete = () => resolve(true);
        tx.onabort = () => resolve(false);
      });
      try {
        const current = await read(tx.objectStore('connection'), active, records.connection);
        const result = current.ok ? await work(tx, current.value) : current;
        if (!result.ok) tx.abort();
        const committed = await done;
        return !committed && result.ok ? fail('storage') : result;
      } catch {
        try {
          tx.abort();
        } catch {
          /* הדפדפן כבר ביטל את העסקה */
        }
        return fail('storage');
      }
    } catch {
      db = undefined;
      return fail('storage');
    }
  }

  function authorized<T>(
    grant: Grant,
    mode: IDBTransactionMode,
    names: Store[],
    work: (tx: IDBTransaction, current: Connection) => Promise<Result<T>>
  ) {
    return transact<T>(mode, names, async (tx, current) => {
      if (!current || !sameGrant(current.grant, grant) || !grantActive(grant, now()))
        return fail('forbidden');
      const result = await work(tx, current);
      return grantActive(grant, now()) ? result : fail('forbidden');
    });
  }

  function choose(previous: Grant | null, next: Connection | null) {
    return transact(
      'readwrite',
      next ? [] : ['library', 'cursor', 'envelope'],
      async (tx, current) => {
        if (previous ? !current || !sameGrant(previous, current.grant) : current)
          return fail('conflict');
        if (next && current && sameGrant(current.grant, next.grant)) return fail('conflict');
        const store = tx.objectStore('connection');
        if (next) {
          const data = records.connection.read(next);
          if (!data.ok) return data;
          if (!grantActive(data.value.grant, now())) return fail('forbidden');
          store.put(data.value, active);
        } else if (current) {
          // כל המשחקים בצימוד אחד. אף לשונית לא יכולה להוסיף בין הביטול לפינוי.
          const scope = key(current.grant);
          tx.objectStore('library').delete(scope);
          tx.objectStore('cursor').delete(range(scope));
          tx.objectStore('envelope').delete(range(scope));
          store.delete(active);
        }
        return ok(next);
      }
    );
  }

  function setTracking(
    grant: Grant,
    game: Game,
    revision: number,
    enabled: boolean,
    profile: string | null = null
  ) {
    return authorized(grant, 'readwrite', [], async (tx, current) => {
      const choice = current.tracking[game];
      if (choice.revision !== revision) return fail('conflict');
      const letterProfile = game === 'find-letter-game' ? (enabled ? profile : null) : current.letterProfile;
      if (choice.enabled === enabled && letterProfile === current.letterProfile) return ok(current);
      // קוראים את הבחירה האחרת מאותה עסקה, גם כששני המשחקים משנים בחירה במקביל.
      const next = records.connection.read({
        ...current,
        letterProfile,
        tracking: { ...current.tracking, [game]: { enabled, revision: revision + 1 } }
      });
      if (next.ok) tx.objectStore('connection').put(next.value, active);
      return next;
    });
  }

  function cache(grant: Grant, next?: Library) {
    return authorized<Library | null>(
      grant,
      next ? 'readwrite' : 'readonly',
      ['library'],
      async (tx) => {
        const store = tx.objectStore('library');
        const current = await read(store, key(grant), records.library);
        if (!current.ok) return current;
        if (current.value && !sameTarget(current.value, grant)) return fail('corrupt');
        if (!next) return current;
        const data = records.library.read(next);
        if (!data.ok) return data;
        if (!sameTarget(next, grant)) return fail('forbidden');
        if (
          current.value?.collections.some((old) =>
            next.collections.some((c) => c.id === old.id && c.data.revision < old.data.revision)
          )
        )
          return fail('conflict');
        store.put(data.value, key(grant));
        return data;
      }
    );
  }

  // המונה והאירועים נכתבים באותה עסקה, בלי מעבר על ההיסטוריה ובלי תלות בחלון התצוגה.
  function append(
    grant: Grant,
    activity: Activity,
    events: readonly LearningEvent[],
    revision: number
  ) {
    return authorized(grant, 'readwrite', ['cursor', 'envelope'], async (tx, connection) => {
      const game = activity.gameId;
      if (!accepts(game, activity) || !events.length) return fail('invalid');
      const choice = connection.tracking[game];
      if (!choice.enabled || choice.revision !== revision) return fail('forbidden');
      const session = events[0].session;
      const cursorKey = [...key(grant), session];
      const cursors = tx.objectStore('cursor');
      const previous = await read(cursors, cursorKey, records.cursor);
      if (!previous.ok) return previous;
      const old = previous.value;
      if (
        old &&
        (!sameTarget(old, grant) || old.session !== session || !sameActivity(old, activity))
      )
        return fail('conflict');
      const first = (old?.written ?? 0) + 1;
      const stream = { schemaVersion: 2, ...target(grant), session } as const;
      const next = records.cursor.read({
        ...stream,
        ...activity,
        written: first + events.length - 1,
        confirmed: old?.confirmed ?? 0
      });
      if (!next.ok) return next;
      // יחידת שליחה זהה גם אם נוספו בינתיים לחיצות או שהיישום נסגר.
      for (let i = 0; i < events.length; i += 100) {
        const batch = fromTracker(
          session,
          { schemaVersion: 1, ...activity },
          events.slice(i, i + 100),
          first + i
        );
        if (!batch.ok) return batch;
        const row = records.envelope.read({ ...stream, value: batch.value });
        if (!row.ok) return row;
        tx.objectStore('envelope').add(row.value, [...queueKey(grant, game), session, first + i]);
      }
      cursors.put(next.value, cursorKey);
      return ok(next.value.written);
    });
  }

  function count(grant: Grant, game: Game) {
    return authorized(grant, 'readonly', ['envelope'], async (tx) =>
      ok(await request(tx.objectStore('envelope').count(queueRange(grant, game))))
    );
  }

  async function check(tx: IDBTransaction, grant: Grant, row: Envelope): Promise<Result<Cursor>> {
    if (!sameTarget(grant, row)) return fail('corrupt');
    const stored = await read(
      tx.objectStore('cursor'),
      [...key(grant), row.session],
      records.cursor
    );
    if (!stored.ok) return stored;
    const c = stored.value;
    if (!c || !sameTarget(grant, c) || c.session !== row.session || !sameActivity(c, row.value))
      return fail('corrupt');
    if (
      row.value.events[0].sequence !== c.confirmed + 1 ||
      c.confirmed + row.value.events.length > c.written
    )
      return fail('gap', c.confirmed + 1);
    return ok(c);
  }

  function first(grant: Grant, game: Game, revision: number, after?: string) {
    return authorized<Envelope | null>(
      grant,
      'readonly',
      ['envelope', 'cursor'],
      async (tx, current) => {
        const choice = current.tracking[game];
        if (!choice.enabled || choice.revision !== revision) return fail('forbidden');
        const item = await request(
          tx.objectStore('envelope').openCursor(queueRange(grant, game, after))
        );
        if (!item) return ok(null);
        const row = records.envelope.read(item.value);
        if (!row.ok) return row;
        const { session, value } = row.value;
        if (!accepts(game, value)) return fail('unsupported');
        if (
          indexedDB.cmp(item.key, [...queueKey(grant, game), session, value.events[0].sequence]) !==
          0
        )
          return fail('corrupt');
        const cursor = await check(tx, grant, row.value);
        return cursor.ok ? row : cursor;
      }
    );
  }

  function confirm(grant: Grant, row: Envelope, raw: unknown, game: Game) {
    return authorized(grant, 'readwrite', ['envelope', 'cursor'], async (tx) => {
      if (!accepts(game, row.value) || !sameTarget(grant, row)) return fail('forbidden');
      const { events } = row.value;
      const last = events[events.length - 1].sequence;
      if (
        !receipt.allows(raw) ||
        raw.accepted + raw.duplicates !== events.length ||
        raw.nextSequence <= last
      )
        return fail('invalid');
      const cursorKey = [...key(grant), row.session];
      const rowKey = [...queueKey(grant, game), row.session, events[0].sequence];
      const outbox = tx.objectStore('envelope');
      const saved = await read(outbox, rowKey, records.envelope);
      if (!saved.ok) return saved;
      if (!saved.value) return ok(false); // לשונית אחרת כבר קיבלה אישור
      if (JSON.stringify(saved.value) !== JSON.stringify(row)) return fail('conflict');
      const cursor = await check(tx, grant, row);
      if (!cursor.ok) return cursor;
      const next = records.cursor.read({ ...cursor.value, confirmed: last });
      if (!next.ok) return next;
      tx.objectStore('cursor').put(next.value, cursorKey);
      outbox.delete(rowKey);
      return ok(true);
    });
  }
  return {
    active: () => transact('readonly', [], async (_, value) => ok(value)),
    choose,
    setTracking,
    cache,
    append,
    count,
    first,
    confirm,
    async close() {
      (await db)?.close();
      db = undefined;
    }
  };
}

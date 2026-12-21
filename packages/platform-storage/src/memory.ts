import { ok, type Stores, type Scope, type Key, type RecordVersion } from 'learning-platform';

function collection() {
  const data = new Map<string, Map<string, RecordVersion[]>>();
  const bucket = (scope: Scope) => JSON.stringify([scope.workspaceId, scope.learnerId]);
  const records = (key: Key) => data.get(bucket(key))?.get(key.id) ?? [];
  return {
    records,
    async append(key: Key, expected: number, payload: unknown) {
      const rows = records(key);
      if (rows.length !== expected) return ok(false);
      const group = data.get(bucket(key)) ?? new Map<string, RecordVersion[]>();
      group.set(key.id, [...rows, { revision: expected + 1, payload: structuredClone(payload) }]);
      data.set(bucket(key), group);
      return ok(true);
    },
    async list(scope: Scope, after = '') {
      const group = data.get(bucket(scope));
      const ids = [...(group?.keys() ?? [])]
        .filter((id) => id > after)
        .sort()
        .slice(0, 100);
      return ok(ids.map((id) => ({ id, revision: group!.get(id)!.length })));
    }
  };
}
export function memory(): Stores {
  const c = collection(),
    t = collection();
  return {
    content: {
      list: c.list,
      publish: c.append,
      async get(key, revision) {
        const rows = c.records(key);
        return ok(structuredClone(rows[(revision ?? rows.length) - 1] ?? null));
      }
    },
    tracking: {
      list: t.list,
      append: t.append,
      async history(key) {
        return ok(structuredClone(t.records(key)));
      }
    }
  };
}

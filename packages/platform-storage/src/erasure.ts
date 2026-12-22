import {
  fail,
  id,
  mediaRefs,
  ok,
  readStoredPublication,
  type ContentStore,
  type Key,
  type Publication,
  type Resource,
  type Result,
  type Scope
} from 'learning-platform';

export type RemoveMedia = Parameters<ContentStore['eraseLearner']>[1];

export function validLearner(scope: Scope) {
  return id.allows(scope.workspaceId) && id.allows(scope.learnerId);
}

export function validSession(key: Key, revision: number) {
  return validLearner(key) && id.allows(key.id) && Number.isSafeInteger(revision) && revision > 0;
}

// גרסה 1 של מפתחות החסימה. הסדר קבוע גם כשסדר השדות באובייקט משתנה.
// סוג המפתח וגבולות הרכיבים כלולים בקלט לגיבוב.
async function digest(...parts: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(['lg-erasure-v1', ...parts]));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export const workspaceDigest = (scope: Scope) => digest('workspace', scope.workspaceId);
export const learnerDigest = (scope: Scope) =>
  digest('learner', scope.workspaceId, scope.learnerId);
export const sessionDigest = (key: Key) =>
  digest('session', key.workspaceId, key.learnerId, key.id);
export const mediaDigest = (scope: Scope, ref: Resource) =>
  digest('private', scope.workspaceId, ref.key, ref.version);

export function trackingDigests(key: Key) {
  return Promise.all([learnerDigest(key), sessionDigest(key)]);
}

function privateRefs(content: Publication) {
  return mediaRefs(content).filter((ref) => ref.provider === 'private');
}

export function publicationDigests(scope: Scope, content: Publication) {
  return Promise.all([
    learnerDigest(scope),
    ...privateRefs(content).map((ref) => mediaDigest(scope, ref))
  ]);
}

// סורקים גם גרסאות היסטוריות. הפניה של הספרייה או של כל תלמיד אחר גוברת
// על כל ההפניות האישיות, בלי תלות בסדר הקריאה או בתפקיד הקובץ בכרטיס.
export function mediaPlan() {
  const candidates = new Map<string, Resource>();
  const shared = new Set<string>();
  return {
    include(owned: boolean, payload: unknown): Result<boolean> {
      const doc = readStoredPublication(payload);
      if (!doc.ok) return fail(doc.reason === 'future' ? 'future' : 'corrupt');
      for (const ref of privateRefs(doc.value.value)) {
        const name = JSON.stringify([ref.key, ref.version]);
        if (owned) candidates.set(name, { ...ref });
        else shared.add(name);
      }
      return ok(true);
    },
    exclusive() {
      return [...candidates].filter(([name]) => !shared.has(name)).map(([, ref]) => ref);
    }
  };
}

export async function removeFiles(refs: Resource[], remove: RemoveMedia): Promise<Result<boolean>> {
  for (const ref of refs) {
    const result = await remove(ref);
    if (!result.ok) return result;
    if (!result.value) return fail('storage');
  }
  return ok(true);
}

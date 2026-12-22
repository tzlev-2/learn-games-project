import assert from 'node:assert/strict';
import {
  fail,
  library,
  ok,
  type Checkpoint,
  type Key,
  type Resource,
  type Result,
  type StoredBatch,
  type StoredPublication,
  type Stores
} from 'learning-platform';

export function batch(sequence = 1): StoredBatch {
  return {
    schemaVersion: 1,
    subject: 'device',
    receivedAt: 1,
    value: {
      schemaVersion: 1,
      gameId: 'wordys-game',
      skillId: 'spelling',
      events: [
        {
          id: 'event-' + sequence,
          sequence,
          at: 1,
          type: 'word.completed',
          data: { word: 'example', beginner: false }
        }
      ]
    }
  };
}

export function checkpoint(key: Key, revision: number): Checkpoint {
  return {
    ...key,
    schemaVersion: 1,
    activityVersion: 1,
    revision,
    position: revision,
    kind: 'independent',
    info: { schemaVersion: 1, gameId: 'wordys-game', skillId: 'spelling' }
  };
}

export function publication(image?: Resource, audio?: Resource): StoredPublication {
  return {
    schemaVersion: 1,
    subject: 'teacher',
    receivedAt: 1,
    value: {
      schemaVersion: 1,
      title: 'set',
      items: [
        {
          type: 'word',
          id: 'one',
          text: 'sample',
          ...(image && { image }),
          ...(audio && { audio })
        }
      ]
    }
  };
}

const value = <T>(result: Result<T>) => {
  assert.ok(result.ok);
  return result.value;
};

export async function erasureContract(first: Stores, second: Stores, workspaceId: string) {
  const { tracking, content } = first;
  const key = { workspaceId, learnerId: 'student', id: 'lesson' };
  const sibling = { ...key, learnerId: 'sibling' };
  const other = { ...key, workspaceId: workspaceId + '-elsewhere' };
  const catalog = { ...library(workspaceId), id: key.id };
  const next = { ...key, id: 'next' };
  for (const stream of [key, sibling, other, next]) {
    assert.deepEqual(await tracking.append(stream, 0, batch(), checkpoint(stream, 1)), ok(true));
  }

  assert.deepEqual(await tracking.eraseLearner(catalog), fail('invalid'));
  assert.deepEqual(await tracking.eraseSession(key, 0), fail('invalid'));
  assert.deepEqual(await tracking.append(key, 1, batch(2), checkpoint(key, 2)), ok(true));
  assert.deepEqual(await second.tracking.eraseSession(key, 1), ok(false));
  const history = value(await tracking.history(key));
  assert.equal(history.length, 2);
  assert.deepEqual(await second.tracking.eraseSession(key, 2), ok(true));
  assert.deepEqual(await tracking.eraseSession(key, 2), ok(false));
  assert.deepEqual(await tracking.history(key), ok([]));
  assert.deepEqual(await tracking.append(key, 0, batch()), fail('forbidden'));
  assert.deepEqual(await tracking.append(key, 0, batch(), checkpoint(key, 1)), fail('forbidden'));
  const rebuilt = await tracking.rebuild!(key, history, checkpoint(key, 2));
  assert.ok(!rebuilt.ok ? rebuilt.reason === 'forbidden' : !rebuilt.value);
  assert.deepEqual(await tracking.resume!(key, batch(2).value.events), fail('forbidden'));
  assert.deepEqual(await tracking.list(key), ok([{ id: next.id, revision: 1 }]));

  // אם הכתיבה קדמה למחיקה, הגרסה שנבחרה לניקוי התיישנה. אחרת הכתיבה אסורה.
  const [cleaned, appended] = await Promise.all([
    tracking.eraseSession(next, 1),
    second.tracking.append(next, 1, batch(2), checkpoint(next, 2))
  ]);
  if (value(cleaned)) assert.deepEqual(appended, fail('forbidden'));
  else {
    assert.deepEqual(appended, ok(true));
    assert.equal(value(await tracking.history(next)).length, 2);
  }
  const last = { ...key, id: 'last' };
  assert.deepEqual(await tracking.append(last, 0, batch(), checkpoint(last, 1)), ok(true));
  const pending = { ...key, id: 'pending' };
  const [deleted, delayed] = await Promise.all([
    tracking.eraseLearner(key),
    second.tracking.append(pending, 0, batch(), checkpoint(pending, 1))
  ]);
  assert.deepEqual(deleted, ok(true));
  assert.deepEqual(delayed, delayed.ok ? ok(true) : fail('forbidden'));
  assert.deepEqual(await second.tracking.list(key), ok([]));
  assert.deepEqual(await second.tracking.eraseLearner(key), ok(true));
  assert.deepEqual(await tracking.append({ ...key, id: 'late' }, 0, batch()), fail('forbidden'));
  for (const stream of [sibling, other]) {
    assert.equal(value(await tracking.history(stream)).length, 1);
    assert.deepEqual(await tracking.append(stream, 1, batch(2), checkpoint(stream, 2)), ok(true));
  }

  const image = { provider: 'private', key: 'image', version: 'v1' };
  const audio = { ...image, key: 'sound' };
  const shared = { ...image, key: 'shared' };
  const common = { ...image, key: 'library' };
  const different = { ...image, version: 'v2' };
  const external = { ...image, provider: 'symbols' };
  assert.deepEqual(await content.publish(key, 0, publication(image, shared)), ok(true));
  assert.deepEqual(await content.publish(key, 1, publication(common, audio)), ok(true));
  assert.deepEqual(await content.publish(next, 0, publication(external, audio)), ok(true));
  assert.deepEqual(await content.publish(sibling, 0, publication(shared)), ok(true));
  assert.deepEqual(await content.publish(sibling, 1, publication(different)), ok(true));
  assert.deepEqual(await content.publish(catalog, 0, publication(common)), ok(true));
  assert.deepEqual(await content.publish(catalog, 1, publication()), ok(true));
  assert.deepEqual(await content.publish(other, 0, publication(image)), ok(true));
  assert.deepEqual(await content.eraseLearner(catalog, async () => ok(true)), fail('invalid'));

  const removed: Resource[] = [];
  const interrupted = await content.eraseLearner(key, async (ref) => {
    removed.push(ref);
    return removed.length === 2 ? fail('storage') : ok(true);
  });
  assert.deepEqual(interrupted, fail('storage'));
  assert.deepEqual(removed, [image, audio]);
  assert.equal(value(await second.content.get(key))?.revision, 2);
  assert.deepEqual(
    await second.content.eraseLearner(sibling, async () => ok(true)),
    fail('conflict')
  );
  const newKey = { ...catalog, id: 'concurrent' };
  const during = await second.content.publish(newKey, 0, publication(image));
  assert.ok(!during.ok || !during.value);
  const retry: Resource[] = [];
  const resumed = await second.content.eraseLearner(key, async (ref) => {
    retry.push(ref);
    return ok(true);
  });
  assert.deepEqual(resumed, ok(true));
  assert.deepEqual(retry, [image, audio]);
  assert.deepEqual(await content.eraseLearner(key, async () => fail('storage')), ok(true));
  assert.deepEqual(await content.list(key), ok([]));
  assert.deepEqual(await content.get(key, 1), ok(null));
  assert.deepEqual(await content.get(next), ok(null));
  assert.deepEqual(await content.publish(key, 0, publication()), fail('forbidden'));
  assert.deepEqual(await content.publish(newKey, 0, publication(image)), fail('forbidden'));
  assert.deepEqual(
    await content.publish(sibling, 2, publication(undefined, audio)),
    fail('forbidden')
  );
  assert.deepEqual(await content.publish(newKey, 0, publication(external)), ok(true));
  assert.deepEqual(await content.publish(other, 1, publication(image)), ok(true));
  for (const stream of [sibling, catalog, other]) {
    assert.equal(value(await content.get(stream, 1))?.revision, 1);
    assert.equal(value(await content.get(stream))?.revision, 2);
  }

  // כששני שותפים נמחקים במקביל, האחרון בלבד אחראי לקובץ המשותף.
  const left = { ...key, learnerId: 'left' };
  const right = { ...key, learnerId: 'right' };
  const joint = { ...image, key: 'joint' };
  for (const target of [left, right])
    assert.deepEqual(await content.publish(target, 0, publication(joint)), ok(true));
  const files: Resource[] = [];
  const remove = async (ref: Resource) => {
    files.push(ref);
    return ok(true);
  };
  const both = await Promise.all([
    content.eraseLearner(left, remove),
    second.content.eraseLearner(right, remove)
  ]);
  for (const [i, target] of [left, right].entries()) {
    if (!both[i].ok) {
      assert.deepEqual(both[i], fail('conflict'));
      assert.deepEqual(await content.eraseLearner(target, remove), ok(true));
    }
  }
  assert.deepEqual(files, [joint]);

  // פרסום מתחרה נכלל בסריקת ההפניות או נדחה. אם התקבל, הקובץ חייב להישאר.
  const race = { ...key, learnerId: 'race' };
  const target = { ...catalog, id: 'target' };
  const file = { ...image, key: 'race' };
  assert.deepEqual(await content.publish(race, 0, publication(file)), ok(true));
  files.length = 0;
  const [erasure, publish] = await Promise.all([
    content.eraseLearner(race, remove),
    second.content.publish(target, 0, publication(file))
  ]);
  assert.deepEqual(erasure, ok(true));
  if (publish.ok && publish.value) {
    assert.deepEqual(files, []);
    assert.equal(value(await content.get(target))?.revision, 1);
  } else {
    assert.deepEqual(files, [file]);
    assert.deepEqual(await content.publish(target, 0, publication(file)), fail('forbidden'));
  }

  // ניסיון נוסף של אותה מחיקה יכול לסיים בזמן שהראשון ממתין למדיה.
  // כשהראשון חוזר אסור לו לשחרר דגל שכבר שייך למחיקה אחרת.
  const slow = { ...key, learnerId: 'slow' };
  const waiting = { ...key, learnerId: 'waiting' };
  const empty = { ...catalog, id: 'empty' };
  for (const stream of [slow, waiting])
    assert.deepEqual(
      await content.publish(stream, 0, publication({ ...image, key: stream.learnerId })),
      ok(true)
    );
  const results: Result<boolean>[] = [];
  const slowResult = await content.eraseLearner(slow, async () => {
    results.push(await second.content.publish(empty, 0, publication()));
    results.push(await second.content.eraseLearner(slow, async () => ok(true)));
    results.push(await second.content.eraseLearner(waiting, async () => fail('storage')));
    return ok(true);
  });
  assert.deepEqual(slowResult, ok(true));
  assert.deepEqual(results, [fail('conflict'), ok(true), fail('storage')]);
  assert.deepEqual(await content.publish(empty, 0, publication()), fail('conflict'));
  assert.deepEqual(await content.eraseLearner(waiting, async () => ok(true)), ok(true));
  assert.deepEqual(await content.publish(empty, 0, publication()), ok(true));
}

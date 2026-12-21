import { expect, it } from 'bun:test';
import { Database } from 'bun:sqlite';
import { reading } from 'learning-engine/reading';
import { repository } from '../src/assessment-sqlite-v1';
import { readAssessmentEvent } from '../src/assessment/document';

const scope = { organization: 'org', learner: 'student', session: 's' };
const start = {
  id: 'one',
  at: 10,
  session: scope.session,
  type: 'assessment.start',
  data: { version: 1, curriculum: reading.id, seed: 1 }
};
const pause = {
  id: 'two',
  at: 11,
  session: scope.session,
  type: 'assessment.pause',
  data: { step: 0 }
};
const original = JSON.stringify(start, null, 2);
const invalid = { ok: false, reason: 'invalid' } as const;
const future = { ok: false, reason: 'future' } as const;

function oldDatabase(payload = original) {
  const db = new Database(':memory:');
  db.run(`CREATE TABLE assessment_events_v1 (
    organization TEXT NOT NULL, learner TEXT NOT NULL, session TEXT NOT NULL,
    position INTEGER NOT NULL, event_id TEXT NOT NULL, payload TEXT NOT NULL,
    PRIMARY KEY (organization,learner,session,position),
    UNIQUE (organization,learner,session,event_id))`);
  db.run('INSERT INTO assessment_events_v1 VALUES (?,?,?,?,?,?)', [
    scope.organization,
    scope.learner,
    scope.session,
    0,
    start.id,
    payload
  ]);
  return db;
}

function rows(db: Database) {
  return db
    .query<{ payload: string }, []>('SELECT * FROM assessment_events_v1 ORDER BY position')
    .all();
}

it('upgrades unversioned documents in memory, appends v1 and reopens a mixed log', () => {
  const db = oldDatabase();
  const backup = db.serialize();
  const store = repository(db, reading);
  expect(store.load(scope)).toEqual({ ok: true, events: [start] });
  expect(
    store.append(scope, 0, { ...start, data: { seed: 1, curriculum: reading.id, version: 1 } })
  ).toEqual({ ok: true, events: [start] });
  expect(store.append(scope, 1, pause)).toEqual({ ok: true, events: [start, pause] });
  const [first, second] = rows(db);
  expect(first.payload).toBe(original);
  const current = JSON.parse(second.payload);
  expect(current).toEqual({
    schemaVersion: 1,
    organization: scope.organization,
    learner: scope.learner,
    position: 1,
    event: pause
  });
  const migrated = readAssessmentEvent(start, scope, 0);
  expect(migrated.ok).toBe(true);
  if (migrated.ok) expect(readAssessmentEvent(migrated.value, scope, 0)).toEqual(migrated);
  const reopened = Database.deserialize(db.serialize());
  db.close();
  const again = repository(reopened, reading);
  expect(again.append(scope, 1, pause)).toEqual({ ok: true, events: [start, pause] });
  expect(again.append(scope, 0, { ...start, at: 12 })).toEqual({ ok: false, reason: 'conflict' });
  expect(again.load(scope)).toEqual({ ok: true, events: [start, pause] });
  expect(rows(reopened)).toEqual([first, second]);
  expect(reopened.query('SELECT version FROM assessment_migrations').all()).toEqual([
    { version: 1 }
  ]);
  reopened.close();
  const restored = Database.deserialize(backup);
  expect(repository(restored, reading).load(scope)).toEqual({ ok: true, events: [start] });
  expect(rows(restored)).toEqual([first]);
  restored.close();
});

it('rejects malformed, ambiguous and future payloads without changing the journal', () => {
  const current = {
    schemaVersion: 1,
    organization: scope.organization,
    learner: scope.learner,
    position: 0,
    event: start
  };
  for (const payload of [
    '{',
    'null',
    '[]',
    JSON.stringify({ ...start, extra: true }),
    JSON.stringify({ ...start, schemaVersion: 0 }),
    JSON.stringify({ ...start, schemaVersion: 1 }),
    JSON.stringify({ ...start, session: 'elsewhere' }),
    JSON.stringify({ ...start, id: 'other' }),
    JSON.stringify({ ...start, data: { ...start.data, version: 2 } }),
    JSON.stringify({ ...start, data: { ...start.data, curriculum: 'other' } }),
    JSON.stringify({ ...pause, id: start.id }),
    JSON.stringify({ ...current, schemaVersion: '1' }),
    JSON.stringify({ ...current, schemaVersion: undefined }),
    JSON.stringify({ ...current, extra: true }),
    JSON.stringify({ ...current, event: { ...start, extra: true } }),
    JSON.stringify({ ...current, event: { ...start, session: 'other' } }),
    JSON.stringify({ ...current, event: { ...start, id: 'other' } }),
    JSON.stringify({ ...current, position: 1 }),
    JSON.stringify({ ...current, learner: 'other' }),
    JSON.stringify({ ...current, organization: 'other' })
  ]) {
    const db = oldDatabase(payload);
    const store = repository(db, reading);
    expect(store.load(scope)).toEqual(invalid);
    expect(store.append(scope, 1, pause)).toEqual(invalid);
    expect(rows(db).map((row) => row.payload)).toEqual([payload]);
    db.close();
  }
  const payload = JSON.stringify({ ...current, schemaVersion: 2 });
  const db = oldDatabase(payload);
  const store = repository(db, reading);
  expect(store.load(scope)).toEqual(future);
  expect(store.append(scope, 1, pause)).toEqual(future);
  expect(rows(db).map((row) => row.payload)).toEqual([payload]);
  db.close();
});

it('validates physical keys, order, scope and revision before acknowledging a write', () => {
  const db = oldDatabase();
  const store = repository(db, reading);
  expect(store.load({ ...scope, organization: '' })).toEqual(invalid);
  expect(store.append(scope, 1.5, pause)).toEqual(invalid);
  expect(store.append(scope, -1, pause)).toEqual(invalid);
  expect(store.append(scope, 1, { ...pause, at: Infinity })).toEqual(invalid);
  expect(store.append(scope, 1, { ...pause, schemaVersion: 2 })).toEqual(invalid);
  expect(store.append(scope, 1, { ...pause, id: start.id })).toEqual({
    ok: false,
    reason: 'conflict'
  });
  db.run('UPDATE assessment_events_v1 SET position=1');
  expect(store.load(scope)).toEqual(invalid);
  db.run('UPDATE assessment_events_v1 SET position=0');
  expect(store.append(scope, 1, pause).ok).toBe(true);
  for (const change of ["event_id='bad'", 'position=3', 'position=-1']) {
    db.run(`UPDATE assessment_events_v1 SET ${change} WHERE position=1`);
    const before = rows(db);
    expect(store.load(scope)).toEqual(invalid);
    expect(store.append(scope, 1, pause)).toEqual(invalid);
    expect(rows(db)).toEqual(before);
    db.run("UPDATE assessment_events_v1 SET position=1,event_id='two' WHERE position<>0");
  }
  db.close();
});

it('blocks unsupported physical versions and silent insert failures', () => {
  const db = oldDatabase();
  const store = repository(db, reading);
  db.run(
    'CREATE TRIGGER ignore_insert BEFORE INSERT ON assessment_events_v1 BEGIN SELECT RAISE(IGNORE); END'
  );
  expect(store.append(scope, 1, pause)).toEqual({ ok: false, reason: 'storage' });
  db.run('INSERT INTO assessment_migrations VALUES (2)');
  expect(store.append(scope, 1, pause)).toEqual(future);
  const newer = repository(db, reading);
  expect(newer.load(scope)).toEqual(future);
  expect(newer.append(scope, 1, pause)).toEqual(future);
  expect(rows(db).map((row) => row.payload)).toEqual([original]);
  db.close();
});

it('rolls back physical migration when a different table occupies the old name', () => {
  const db = new Database(':memory:');
  db.run('CREATE TABLE assessment_events_v1 (payload TEXT)');
  db.run("INSERT INTO assessment_events_v1 VALUES ('kept')");
  expect(repository(db, reading).load(scope)).toEqual({ ok: false, reason: 'storage' });
  expect(db.query('SELECT payload FROM assessment_events_v1').all()).toEqual([{ payload: 'kept' }]);
  expect(
    db.query("SELECT name FROM sqlite_schema WHERE name='assessment_migrations'").all()
  ).toEqual([]);
  db.close();
});

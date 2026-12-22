// מיגרציה ראשונה. לכל תחום טבלה נפרדת גם כששניהם יושבים על אותו ספק.
export const tables = { content: 'lg_content_v1', tracking: 'lg_tracking_v1' } as const;
export type Domain = keyof typeof tables;
export function migrationV1(domain: Domain) {
  return `CREATE TABLE IF NOT EXISTS ${tables[domain]} (
    workspace_id TEXT NOT NULL, learner_id TEXT NOT NULL, stream_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0), payload TEXT NOT NULL,
    PRIMARY KEY (workspace_id, learner_id, stream_id, revision)
  )`;
}

// גרסאות המקור הקיימות אינן משתנות. אינדקס האירועים ונקודות ההמשך ניתנים לשחזור.
export const positions = 'lg_tracking_positions_v1';
export const checkpoints = 'lg_tracking_checkpoints_v1';
export const writeGuard = 'lg_tracking_guard_v1';
const key = 'workspace_id,learner_id,stream_id';
const scope = `workspace_id TEXT NOT NULL, learner_id TEXT NOT NULL, stream_id TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0)`;
const trackingV2 = [
  `CREATE TABLE IF NOT EXISTS ${positions} (
    ${scope}, schema_version INTEGER NOT NULL, sequence INTEGER NOT NULL CHECK (sequence > 0),
    event_id TEXT NOT NULL, question_id TEXT NOT NULL,
    PRIMARY KEY (${key},sequence), UNIQUE (${key},event_id)
  )`,
  `CREATE INDEX IF NOT EXISTS lg_tracking_questions_v1
    ON ${positions} (${key},question_id,sequence DESC)`,
  `CREATE TABLE IF NOT EXISTS ${checkpoints} (
    ${scope}, payload TEXT NOT NULL, dirty INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (${key},revision)
  )`
];

// שינוי ידני או מחיקה באמצע הרצף לא יתגלו בבדיקת הקצה בלבד.
// מסמנים את נקודת הקצה לשחזור בלי לשנות את המסמך, גם אם הוא מגרסה עתידית.
function invalidation(postgres: boolean) {
  const match =
    'workspace_id=OLD.workspace_id AND learner_id=OLD.learner_id AND stream_id=OLD.stream_id';
  const mark = `UPDATE ${checkpoints} SET dirty=1 WHERE dirty=0 AND ${match}
    AND revision=(SELECT MAX(revision) FROM ${checkpoints} WHERE ${match})`;
  const sources = [tables.tracking, positions];
  // נקודה נוצרת בהוספה בלבד. לאחר עריכה חיצונית של המטען אי אפשר לסמוך גם על מסמך תקין תחבירית.
  const untrusted = `UPDATE ${checkpoints} SET dirty=2 WHERE ${match} AND revision=OLD.revision`;
  if (postgres)
    return [
      `CREATE OR REPLACE FUNCTION lg_tracking_invalidate_v1() RETURNS trigger LANGUAGE plpgsql
     AS $$ BEGIN ${mark}; RETURN OLD; END; $$`,
      `CREATE OR REPLACE FUNCTION lg_checkpoint_invalidate_v1() RETURNS trigger LANGUAGE plpgsql
     AS $$ BEGIN ${untrusted}; RETURN OLD; END; $$`,
      `CREATE OR REPLACE TRIGGER lg_checkpoint_edited AFTER UPDATE OF payload ON ${checkpoints}
     FOR EACH ROW EXECUTE FUNCTION lg_checkpoint_invalidate_v1()`,
      ...sources.map(
        (table) => `CREATE OR REPLACE TRIGGER ${table}_invalidate
      AFTER DELETE OR UPDATE ON ${table} FOR EACH ROW EXECUTE FUNCTION lg_tracking_invalidate_v1()`
      )
    ];
  return [
    // טבלה ריקה תמיד. ב־D1 האילוץ מאפשר לבטל עסקה גם בפקודה שנדחתה בשקט.
    `CREATE TABLE IF NOT EXISTS ${writeGuard} (incomplete INTEGER NOT NULL CHECK (incomplete=0))`,
    `CREATE TRIGGER IF NOT EXISTS lg_checkpoint_edited AFTER UPDATE OF payload ON ${checkpoints}
     BEGIN ${untrusted}; END`,
    ...sources.flatMap((table) =>
      ['DELETE', 'UPDATE'].map(
        (action) =>
          `CREATE TRIGGER IF NOT EXISTS ${table}_invalidate_${action}
       AFTER ${action} ON ${table} BEGIN ${mark}; END`
      )
    )
  ];
}

export const erased = { content: 'lg_content_erased_v1', tracking: 'lg_tracking_erased_v1' };
export const erasing = 'lg_content_erasing_v1';
export const erasureGuard = 'lg_erasure_guard_v1';

// אלה אינדקסים פיזיים בלבד. אין בהם עותק של מסמך, מזהה תלמיד או מפתח קובץ.
function erasure(domain: Domain) {
  const statements = [
    // תמיד ריקה. הבדיקה האחרונה בעסקה מבטלת מחיקה חלקית גם ב־D1.
    `CREATE TABLE IF NOT EXISTS ${erasureGuard} (incomplete INTEGER NOT NULL CHECK (incomplete=0))`,
    `CREATE TABLE IF NOT EXISTS ${erased[domain]} (
       digest TEXT PRIMARY KEY NOT NULL CHECK (length(digest)=64)
     )`
  ];
  if (domain === 'content')
    statements.push(`CREATE TABLE IF NOT EXISTS ${erasing} (
      workspace_digest TEXT PRIMARY KEY NOT NULL CHECK (length(workspace_digest)=64),
      learner_digest TEXT NOT NULL CHECK (length(learner_digest)=64)
    )`);
  return { version: domain === 'tracking' ? 3 : 2, statements };
}

/** כל שלב ניתן להרצה חוזרת, גם לאחר עצירה בין פקודות של שדרוג מקומי. */
export function migrations(domain: Domain, dialect: 'sqlite' | 'postgres' = 'sqlite') {
  return [
    { version: 1, statements: [migrationV1(domain)] },
    ...(domain === 'tracking'
      ? [{ version: 2, statements: [...trackingV2, ...invalidation(dialect === 'postgres')] }]
      : []),
    erasure(domain)
  ];
}

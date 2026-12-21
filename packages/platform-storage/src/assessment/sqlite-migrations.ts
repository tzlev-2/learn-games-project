import type { Database } from 'bun:sqlite';

// המספור הפיזי מקומי למתאם. מסד משותף יכול לנהל טבלאות אחרות בגרסאות שונות.
export const assessmentMigrations = [
  {
    version: 1,
    sql: `CREATE TABLE IF NOT EXISTS assessment_events_v1 (
      organization TEXT NOT NULL, learner TEXT NOT NULL, session TEXT NOT NULL,
      position INTEGER NOT NULL, event_id TEXT NOT NULL, payload TEXT NOT NULL,
      PRIMARY KEY (organization,learner,session,position),
      UNIQUE (organization,learner,session,event_id))`
  }
] as const;

const history = 'SELECT version FROM assessment_migrations ORDER BY version';

/** בודקים שוב בתוך עסקת הכתיבה למקרה שמתאם חדש יותר שדרג את המסד הפתוח. */
export function assessmentVersion(db: Database): number | 'future' | 'invalid' {
  const applied = db.query<{ version: number }, []>(history).all();
  if (applied.some(({ version }) => version > assessmentMigrations.length)) return 'future';
  if (applied.some(({ version }, i) => version !== i + 1)) return 'invalid';
  return applied.length;
}

export function migrateAssessment(db: Database) {
  return db
    .transaction(() => {
      db.run('CREATE TABLE IF NOT EXISTS assessment_migrations (version INTEGER PRIMARY KEY)');
      const applied = assessmentVersion(db);
      if (typeof applied !== 'number') return applied;
      for (const migration of assessmentMigrations.slice(applied)) {
        db.run(migration.sql);
        // טבלה באותו שם אינה בהכרח היומן הישן. כשל כאן מבטל גם את רישום המיגרציה.
        db.query(
          `SELECT organization, learner, session, position, event_id, payload
          FROM assessment_events_v1 LIMIT 0`
        ).all();
        db.run('INSERT INTO assessment_migrations (version) VALUES (?)', [migration.version]);
      }
      return undefined;
    })
    .immediate();
}

import type { D1Database } from '@cloudflare/workers-types';
import { args, byKey } from './queries';
import { checkpoints, tables, writeGuard } from './migration';
import { sqlStores } from './sql';

export function d1(db: D1Database) {
  return sqlStores(
    async (sql, args) => {
      const result = await db
        .prepare(sql)
        .bind(...args)
        .all();
      if (!result.success) throw new Error('D1');
      return result.results;
    },
    async (commands, projection) => {
      // כל פקודה מוסיפה שורה אחת. כישלון בתנאי הגרסה מחזיר אפס בכל שאר הפקודות.
      // שגיאה באחת מהן מבטלת את העסקה כולה, כולל הכתיבה ליומן.
      const statements = commands.map(({ sql, params, guarded }) =>
        db.prepare(guarded ?? sql).bind(...params)
      );
      if (projection) {
        // נקודת ההמשך היא הכתיבה האחרונה בשרשרת. אם פקודה באמצע הושתקה,
        // האילוץ נכשל בתוך העסקה, לפני החזרת התוצאות ליישום.
        const values = [...args(projection.key), projection.revision];
        statements.push(
          db
            .prepare(
              `INSERT INTO ${writeGuard} (incomplete)
         SELECT 1 WHERE EXISTS (SELECT 1 FROM ${tables.tracking} WHERE ${byKey} AND revision=?)
         AND NOT EXISTS (SELECT 1 FROM ${checkpoints} WHERE ${byKey} AND revision=?)`
            )
            .bind(...values, ...values)
        );
      }
      const results = await db.batch(statements);
      const inserted = results[0].results.length === 1;
      if (
        results.length !== statements.length ||
        results.some(
          (result, i) =>
            !result.success || result.results.length !== Number(i < commands.length && inserted)
        )
      )
        throw Error('D1 tracking');
      return inserted;
    },
    async (commands) => {
      const results = await db.batch(
        commands.map(({ sql, params }) => db.prepare(sql).bind(...params))
      );
      if (results.some((result) => !result.success)) throw Error('D1 reindex');
    }
  );
}

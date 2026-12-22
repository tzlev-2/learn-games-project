import { identityMigrations } from 'platform-storage/identity/migration';
import { migrations } from 'platform-storage/migration';

// מעבירים כל טריגר כפקודה שלמה, ללא פיצול מחרוזות SQL לפי נקודה־פסיק.
const domain = process.argv[2];
if (domain !== 'identity' && domain !== 'content' && domain !== 'tracking') {
  throw Error('Expected identity, content or tracking');
}
const steps = domain === 'identity' ? identityMigrations : migrations(domain);
// במערכת קיימת מפיקים רק צעדים חדשים, לאחר בדיקת המבנה הפיזי של היעד.
const after = process.argv[3] ?? '0';
if (!/^(0|[1-9]\d*)$/.test(after) || Number(after) > steps.at(-1)!.version || process.argv[4])
  throw Error('Expected previous schema version');
const statements = steps
  .filter((step) => step.version > Number(after))
  .flatMap((step) => step.statements.map((sql) => ({ sql })));
console.log(JSON.stringify(statements));

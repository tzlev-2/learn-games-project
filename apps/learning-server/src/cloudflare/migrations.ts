import { identityMigrations } from 'platform-storage/identity/migration';
import { migrations } from 'platform-storage/migration';

// מעבירים כל טריגר כפקודה שלמה, ללא פיצול מחרוזות SQL לפי נקודה־פסיק.
const domain = process.argv[2];
if (domain !== 'identity' && domain !== 'content' && domain !== 'tracking') {
  throw Error('Expected identity, content or tracking');
}
const steps = domain === 'identity' ? identityMigrations : migrations(domain);
console.log(JSON.stringify(steps.flatMap(({ statements }) => statements.map((sql) => ({ sql })))));

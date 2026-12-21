import { migrationV1 } from 'platform-storage/migration';
for (const domain of ['content', 'tracking'] as const) console.log(migrationV1(domain) + ';');

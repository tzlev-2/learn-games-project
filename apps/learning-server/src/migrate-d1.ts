import { migrations } from 'platform-storage/migration';
for (const domain of ['content', 'tracking'] as const) {
  for (const step of migrations(domain)) {
    console.log(`-- ${domain} v${step.version}`);
    for (const statement of step.statements) console.log(statement + ';');
  }
}

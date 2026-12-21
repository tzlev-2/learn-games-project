import { Miniflare } from 'miniflare';
import { build } from 'esbuild';
import { access, contract } from './contract.ts';
import { migrationV1 } from '../../../packages/platform-storage/src/migration.ts';

const result = await build({
  entryPoints: ['src/worker.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  write: false
});
const mf = new Miniflare({
  modules: true,
  compatibilityDate: '2026-03-01',
  script: result.outputFiles[0].text,
  bindings: { LG_ACCESS: access, LG_LOCAL_DEMO: '1' },
  d1Databases: ['DB', 'TRACKING_DB']
});
try {
  const publicResponse = await mf.dispatchFetch('https://worker.example/health');
  if (publicResponse.status !== 503) throw Error('Public demo access');
  const catalog = await mf.getD1Database('DB');
  const ledger = await mf.getD1Database('TRACKING_DB');
  await catalog.prepare(migrationV1('content')).run();
  await ledger.prepare(migrationV1('tracking')).run();
  await contract(async (req) => {
    const response = await mf.dispatchFetch(req.url, {
      method: req.method,
      headers: Object.fromEntries(req.headers.entries()),
      body: req.method === 'GET' ? undefined : await req.text()
    });
    return new Response(await response.text(), { status: response.status });
  });
  console.log('D1 / workerd OK');
} finally {
  await mf.dispose();
}

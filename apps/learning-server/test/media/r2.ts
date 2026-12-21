import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { mediaContract } from './contract.ts';

const result = await build({
  entryPoints: ['test/media/worker.ts'],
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
  r2Buckets: ['MEDIA']
});
try {
  const bucket = await mf.getR2Bucket('MEDIA');
  await mediaContract(
    async (request) => {
      const response = await mf.dispatchFetch(request.url, {
        method: request.method,
        headers: Object.fromEntries(request.headers),
        body: request.body ? await request.arrayBuffer() : undefined
      });
      return new Response(await response.arrayBuffer(), {
        status: response.status,
        headers: Object.fromEntries(response.headers)
      });
    },
    async (ref, change) => {
      const { objects } = await bucket.list();
      const item = objects.find((o) => o.key.endsWith('/' + ref.key + '/' + ref.version));
      if (!item) throw new Error('missing test object');
      const stored = await bucket.get(item.key);
      if (!stored) throw new Error('missing test data');
      const original = new Uint8Array(await stored.arrayBuffer());
      await bucket.put(item.key, change(original));
      return original;
    }
  );
  console.log('Private media / R2 / workerd OK');
} finally {
  await mf.dispose();
}

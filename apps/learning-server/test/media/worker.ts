import '../../src/worker-config';
import type { R2Bucket } from '@cloudflare/workers-types';
import { r2MediaStore } from '../../src/media';
import { testServer } from './server';

let server: ReturnType<typeof testServer> | undefined;
export default {
  fetch(request: Request, env: { MEDIA: R2Bucket }) {
    server ??= testServer(r2MediaStore(env.MEDIA));
    return server.app.fetch(request);
  }
};

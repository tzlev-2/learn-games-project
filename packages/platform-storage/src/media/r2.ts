import type { R2Bucket } from '@cloudflare/workers-types';
import { fail, ok } from 'learning-platform';
import { maxObjectBytes, mediaStore } from './store';

/** הקישור חייב להיות לדלי מדיה פרטי. הלקוח אינו מקבל קישור ישיר או הרשאת דלי. */
export function r2MediaStore(bucket: R2Bucket) {
  return mediaStore({
    async remove(name) {
      await bucket.delete(name);
      return ok(true);
    },
    async create(name, bytes) {
      const result = await bucket.put(name, bytes, { onlyIf: { etagDoesNotMatch: '*' } });
      return ok(result !== null);
    },
    async read(name) {
      const object = await bucket.get(name);
      if (!object) return fail('not_found');
      if (object.size > maxObjectBytes) {
        await object.body.cancel();
        return fail('corrupt');
      }
      return ok(new Uint8Array(await object.arrayBuffer()));
    }
  });
}

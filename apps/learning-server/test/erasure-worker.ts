import '../src/worker-config';
import type { D1Database } from '@cloudflare/workers-types';
import { d1 } from 'platform-storage/d1';
import { erasureContract } from './erasure-contract';

export default {
  async fetch(_request: Request, env: { CONTENT: D1Database; TRACKING: D1Database }) {
    const stores = () => ({
      content: d1(env.CONTENT).content,
      tracking: d1(env.TRACKING).tracking
    });
    await erasureContract(stores(), stores(), 'here');
    return new Response('OK');
  }
};

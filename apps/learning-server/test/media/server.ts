import { Hono } from 'hono';
import { fail, type Principal } from 'learning-platform';
import { memory } from 'platform-storage/memory';
import { createApi } from '../../src/api';
import { services } from '../../src/service';
import { createMediaApi, type MediaStore } from '../../src/media';

export const teacher: Principal = {
  subject: 'teacher',
  workspaceId: 'w',
  learners: '*',
  permissions: ['library.read', 'library.publish', 'content.read', 'content.publish']
};
const roles = new Map<string, Principal>([
  ['teacher', teacher],
  ['foreign', { ...teacher, subject: 'foreign', workspaceId: 'outside' }],
  [
    'device',
    {
      ...teacher,
      subject: 'device',
      learners: ['a'],
      permissions: ['content.read', 'learning.record']
    }
  ],
  [
    'summary',
    { ...teacher, subject: 'summary', learners: ['a'], permissions: ['learning.summary.read'] }
  ],
  ['reader', { ...teacher, subject: 'reader', learners: [], permissions: ['library.read'] }],
  [
    'publisher',
    { ...teacher, subject: 'publisher', learners: ['a'], permissions: ['content.publish'] }
  ]
]);
const authenticate = async (request: Request) =>
  roles.get(request.headers.get('x-test-role') ?? '') ?? null;

export function testServer(store: MediaStore) {
  const stores = memory();
  const now = () => 123456;
  const media = createMediaApi({
    store: {
      read: store.read,
      async create(document) {
        // אותו חוזה בודק כתיבה מותנית בשני הספקים, לרבות בתוך workerd.
        const first = await store.create(document);
        if (!first.ok) return first;
        const second = await store.create(document);
        return !second.ok && second.reason === 'conflict' ? first : fail('corrupt');
      }
    },
    authenticate,
    now,
    readContent: services(stores).read
  });
  const api = createApi({ ...stores, authenticate, now, media: media.mediaPolicy });
  const app = new Hono().route('/', media.app).route('/', api);
  return { app, mediaPolicy: media.mediaPolicy };
}

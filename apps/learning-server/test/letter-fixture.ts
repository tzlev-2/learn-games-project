import assert from 'node:assert/strict';
import type { Database } from 'bun:sqlite';
import { fail, type Observation, type Principal } from 'learning-platform';
import { sqliteIdentity } from 'platform-storage/identity/sqlite';
import { sqlite } from 'platform-storage/sqlite';
import { createProduct } from '../src/product';
import { services } from '../src/service';
import { client } from './identity/contract';

export const activity = {
  schemaVersion: 1,
  gameId: 'find-letter-game',
  skillId: 'letter-recognition'
} as const;
export const board = ['ga', 'b__hirik', 'ba', 'b__none', 'da', 'g__none'];

export function attempt(
  sequence: number,
  question: string,
  n: number,
  selected: string
): Observation {
  return {
    type: 'question.attempt',
    id: 'selection-' + sequence,
    sequence,
    at: sequence * 1000,
    data: {
      question,
      attempt: n,
      target: 'ba',
      selected,
      correct: selected === 'ba',
      elapsedMs: sequence * 500,
      boardVersion: 1,
      board: JSON.stringify(board),
      grid: '2x3',
      voice: true
    }
  };
}

/** המפגשים נזרעים בשירות הקליטה. הקריאות עוברות דרך זהויות, הרשאות ונתיבי המוצר. */
export async function letterFixture(db: Database) {
  let time = 1_800_000_000_000;
  const now = () => time;
  const stores = sqlite(db);
  const app = createProduct({
    ...stores,
    now,
    identity: sqliteIdentity(db),
    media: {
      async create() {
        return fail('forbidden');
      },
      async remove() {
        return fail('forbidden');
      },
      async read() {
        return fail('forbidden');
      }
    },
    deviceLifetimeMs: null,
    async identify(request) {
      const subject = /^user=([a-z0-9-]+)$/.exec(request.headers.get('cookie') ?? '')?.[1];
      return subject ? { subject, email: subject + '@example.test' } : null;
    }
  });
  const api = client(async (req) => app.fetch(req));
  const { workspace, first, second, a } = await api.setup();
  const scope = { workspaceId: String(workspace.id), learnerId: String(a.id) };
  const device: Principal = {
    subject: 'recorder',
    workspaceId: scope.workspaceId,
    learners: [scope.learnerId],
    permissions: ['learning.record']
  };
  const service = services({ ...stores, now });
  const send = async (
    id: string,
    events: Observation[],
    info: { gameId: string; skillId: string } = activity
  ) => {
    const reply = await service.receive(
      device,
      { ...scope, id },
      { schemaVersion: 1, ...info, events }
    );
    assert.ok(reply.ok);
    return reply.value;
  };
  const grant = async (role: 'summary' | 'events' | 'typing') => {
    const invitation = await api.invite(first, role, time + 86_400_000);
    await api.call(api.acceptPath, api.guest, 'POST', { token: invitation.token });
    return () => api.call(first + '/invitations/' + invitation.id, api.owner, 'DELETE');
  };

  await send(
    'words',
    [
      {
        type: 'word.started',
        id: 'w1',
        sequence: 1,
        at: 1,
        data: { word: 'abc', beginner: false }
      },
      {
        type: 'word.edit',
        id: 'w2',
        sequence: 2,
        at: 2,
        data: {
          word: 'abc',
          position: 1,
          added: 'x',
          removed: '',
          errorAt: 1,
          blocked: false,
          source: 'virtual'
        }
      },
      {
        type: 'word.completed',
        id: 'w3',
        sequence: 3,
        at: 3,
        data: { word: 'abc', beginner: false }
      }
    ],
    { gameId: 'wordys-game', skillId: 'spelling' }
  );
  const miss = attempt(1, 'private-question', 1, 'b__hirik');
  const correction = attempt(2, 'private-question', 2, 'ba');
  await send('letters', [miss]);
  time += 5_000;
  await send('letters', [correction, attempt(3, 'another', 1, 'ba')]);
  const updatedAt = time;
  time += 5_000;
  return { app, api, first, second, send, grant, updatedAt, miss, correction };
}

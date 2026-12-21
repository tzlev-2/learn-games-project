import { expect, test } from 'bun:test';
import { correctedWords, type Principal } from 'learning-platform';
import { memory } from 'platform-storage/memory';
import { services } from '../src/service';

const sequence = (steps: string[]) =>
  steps.map((step, i) => ({
    id: 'e' + i,
    type: 'word.' + step,
    at: 100 + i,
    sequence: i + 1,
    data: { word: 'ab', beginner: true }
  }));
const events = sequence(['started', 'error', 'error', 'hint', 'completed']);

test('corrections require completion of the same word occurrence', () => {
  expect(correctedWords(events)).toEqual(1);
  expect(correctedWords([...events, ...events])).toEqual(2);
  expect(correctedWords(sequence(['started', 'error', 'started', 'completed']))).toEqual(0);
  expect(correctedWords(sequence(['started', 'error']))).toEqual(0);
  expect(correctedWords([...events.slice(0, 3), { ...events[4], data: { word: 'c' } }])).toEqual(0);
});

test('server receipt time and correction count survive redelivery without disclosing typing', async () => {
  const stores = memory();
  const key = { workspaceId: 'w', learnerId: 's', id: 'meeting' };
  const actor: Principal = {
    subject: 'd',
    workspaceId: 'w',
    learners: ['s'],
    permissions: ['learning.record']
  };
  const report: Principal = { ...actor, subject: 't', permissions: ['learning.summary.read'] };
  const batch = { schemaVersion: 1, gameId: 'wordys-game', skillId: 'spelling', events };
  const svc = (now: number) => services({ ...stores, includeReport: true, now: () => now });
  expect((await svc(500).receive(actor, key, { ...batch, events: events.slice(0, 3) })).ok).toBe(
    true
  );
  expect((await svc(600).receive(actor, key, batch)).ok).toBe(true);
  expect(await svc(700).receive(actor, key, batch)).toMatchObject({
    value: { accepted: 0, duplicates: 5 }
  });
  const summary = await svc(800).inspect(report, key, false);
  expect(summary).toMatchObject({
    value: {
      updatedAt: 600,
      evaluatorVersion: 1,
      correctedWords: 1,
      metrics: { started: 1, hints: 1, errors: 2, completed: 1 }
    }
  });
  expect(JSON.stringify(summary)).not.toContain('"ab"');
  expect(await svc(800).inspect(report, key, true)).toEqual({ ok: false, reason: 'forbidden' });
});

test('image and sound references must be approved for their exact usage', async () => {
  const svc = services({
    ...memory(),
    media: async (_actor, _key, ref, usage) => ref.key === usage
  });
  const key = { workspaceId: 'w', learnerId: 's', id: 'lesson' };
  const actor: Principal = {
    subject: 't',
    workspaceId: 'w',
    learners: ['s'],
    permissions: ['content.publish']
  };
  const image = { provider: 'private', key: 'image', version: '1' };
  const audio = { ...image, key: 'audio' };
  const item = { id: 'word', type: 'word', text: 'ab', image, audio };
  const data = { schemaVersion: 1, title: 'test', expectedRevision: 0 };
  expect(await svc.write(actor, key, { ...data, items: [{ ...item, audio: image }] })).toEqual({
    ok: false,
    reason: 'forbidden'
  });
  expect((await svc.write(actor, key, { ...data, items: [item] })).ok).toBe(true);
});

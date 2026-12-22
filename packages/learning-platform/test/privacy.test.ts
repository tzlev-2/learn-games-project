import { expect, it } from 'bun:test';
import { learnerExportV1, readLearnerExport, type LearnerExport } from 'learning-platform/privacy';

const pin = { id: 'list', revision: 3 };
const word = { id: 'w', type: 'word' as const, text: 'מַיִם' };
const assignment = {
  ...pin,
  receivedAt: 12,
  value: { schemaVersion: 1 as const, title: 'אוסף', items: [word] }
};
const event = {
  id: 'e',
  sequence: 1,
  at: 15,
  type: 'question.attempt',
  data: {
    question: 'q',
    target: 'b',
    selected: 'b',
    correct: true,
    attempt: 1,
    elapsedMs: 120,
    boardVersion: 1,
    board: '["a","b"]',
    grid: '2x3',
    voice: false
  }
};
const session = {
  id: 'practice',
  gameId: 'find-letter-game',
  skillId: 'letter-recognition',
  receivedAt: 30,
  events: [event]
};
const file: LearnerExport = {
  schemaVersion: 1,
  exportedAt: 50,
  nickname: 'שַׁחַר',
  retentionDays: null,
  sessions: [
    session,
    {
      id: 'spelling',
      gameId: 'wordys-game',
      skillId: 'spelling',
      content: pin,
      receivedAt: 41,
      events: [{ id: 'w1', sequence: 1, at: 40, type: 'word.started', data: { word: word.text } }]
    }
  ],
  assignments: [assignment]
};
const invalid = { ok: false, reason: 'invalid' };

it('preserves both activities, pointing, publication revision and the explicit policy', () => {
  for (const retentionDays of [null, 90]) {
    const raw = { ...file, retentionDays };
    const stored = JSON.parse(JSON.stringify(raw));
    expect(learnerExportV1.allows(stored)).toBe(true);
    expect(readLearnerExport(stored)).toEqual({ ok: true, from: 1, value: raw });
  }
});

it('rejects unversioned, old and malformed files without changing the source', () => {
  const { schemaVersion, ...unversioned } = file;
  for (const raw of [
    unversioned,
    { ...file, schemaVersion: 0 },
    { ...file, schemaVersion: '1' },
    { ...file, retentionDays: 0 },
    { ...file, retentionDays: 1.25 },
    { ...file, exportedAt: -1 },
    { ...file, sessions: [{ ...session, events: [{ ...event, sequence: 0 }] }] },
    { ...file, assignments: [{ ...assignment, revision: 0 }] },
    { ...file, assignments: [{ ...assignment, value: { ...assignment.value, schemaVersion: 2 } }] }
  ]) {
    const original = structuredClone(raw);
    expect(readLearnerExport(raw)).toEqual(invalid);
    expect(raw).toEqual(original);
  }
  expect(readLearnerExport({ schemaVersion: schemaVersion + 1 })).toEqual({
    ok: false,
    reason: 'future'
  });
});

it('fails closed on access metadata, additional event fields and private media', () => {
  const media = { provider: 'private', key: 'file', version: 'v1' };
  for (const raw of [
    { ...file, workspaceId: 'w' },
    { ...file, learnerId: 'other' },
    { ...file, token: 'test' },
    { ...file, sessions: [{ ...session, subject: 'teacher' }] },
    {
      ...file,
      sessions: [{ ...session, events: [{ ...event, data: { ...event.data, deviceId: 'other' } }] }]
    },
    { ...file, assignments: [{ ...assignment, subject: 'owner' }] },
    ...[{ image: media }, { audio: media }].map((fields) => ({
      ...file,
      assignments: [
        { ...assignment, value: { ...assignment.value, items: [{ ...word, ...fields }] } }
      ]
    }))
  ])
    expect(readLearnerExport(raw)).toEqual(invalid);
});

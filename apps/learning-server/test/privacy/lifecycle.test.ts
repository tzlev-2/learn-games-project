import { expect, test } from 'bun:test';
import type { RecordVersion } from 'learning-platform';
import {
  acceptsCleanup,
  assignmentData,
  changeRetention,
  cleanup,
  cutoff,
  erase,
  matchesTarget,
  sessionData
} from '../../../../packages/learning-platform/src/privacy/lifecycle';
import { batch } from './contract';

const scope = { workspaceId: 'w', learnerId: 'a' };
const day = 86_400_000;
const command = { ...scope, confirm: 'cleanup', retentionDays: 5, before: 2 * day } as const;

test('manual by default, full server days, no policy reduction or changed target', () => {
  expect(cutoff(day, null)).toBeNull();
  expect(cutoff(day, 5)).toBe(0);
  expect(cutoff(7 * day, 5)).toBe(2 * day);
  expect(acceptsCleanup(command, 7 * day, 5)).toBe(true);
  expect(acceptsCleanup(command, 7 * day - 1, 5)).toBe(false);
  expect(acceptsCleanup(command, 7 * day, 4)).toBe(false);
  expect(acceptsCleanup(command, 7 * day, null)).toBe(false);
  expect(matchesTarget(scope, { ...scope, learnerId: 'b' })).toBe(false);
  expect(erase.allows({ ...scope, confirm: 'cleanup' })).toBe(false);
  expect(cleanup.allows(command)).toBe(true);
  for (const retentionDays of [0, -1, 2.5, '2', undefined, Number.MAX_SAFE_INTEGER + 1])
    expect(changeRetention.allows({ ...scope, retentionDays })).toBe(false);
});

test('legacy batches use latest receipt, not event time or array order, and omit storage attributes', () => {
  const rows = batch.events.map((event, i) => ({
    revision: i + 1,
    payload: {
      subject: 'internal',
      receivedAt: i === 0 ? 50 : 30,
      value: { ...batch, events: [event] }
    }
  }));
  const session = sessionData('s', rows);
  expect(session).toMatchObject({ ok: true, value: { receivedAt: 50, events: batch.events } });
  expect(JSON.stringify(session)).not.toContain('internal');
  expect(sessionData('s', [rows[1]])).toEqual({ ok: false, reason: 'corrupt' });
  for (const project of [
    sessionData,
    (id: string, rows: RecordVersion[]) => assignmentData(id, rows[0])
  ]) {
    for (const [payload, reason] of [
      [{}, 'corrupt'],
      [{ schemaVersion: 2 }, 'future']
    ] as const)
      expect(project('s', [{ revision: 1, payload }])).toEqual({ ok: false, reason });
  }
});

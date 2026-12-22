import { type } from 'arktype';
import { id } from '../../schemas/v1';
import { digest } from './v1';

export const retentionDays = type('number.integer > 0').narrow(Number.isSafeInteger).or('null');
const base = { '+': 'reject', schemaVersion: '1', scopeHash: digest } as const;
const scoped = { ...base, workspaceId: id, learnerId: id };

// בתום המחיקה אין עוד עמודות שמזהות את הסביבה או התלמיד.
export const privacyV1 = type({
  ...scoped,
  state: "'retention'",
  days: retentionDays
})
  .or({
    ...scoped,
    state: "'pending'",
    days: 'null'
  })
  .or({
    ...base,
    state: "'done'",
    workspaceId: 'null',
    learnerId: 'null',
    days: 'null'
  });

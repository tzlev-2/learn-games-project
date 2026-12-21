import { type } from 'arktype';
import { id } from '../../schemas/v1';
import { digest, time } from './v1';

const action = type({ '+': 'reject', subject: id, at: time });
// רק null מפורש מציין אישור עד לביטול. זמן מימוש הקוד תמיד מוגבל.
const approval = type({
  '+': 'reject',
  workspaceId: id,
  learnerId: id,
  subject: id,
  at: time,
  expiresAt: time.or('null')
});
const activation = type({ '+': 'reject', at: time, tokenHash: digest });
// אישור, מימוש וביטול הם מצבים באותה רשומה. כתיבה מתחרה אינה יכולה להחיות מכשיר שבוטל.
export const pairingV2 = type({
  '+': 'reject',
  schemaVersion: '2',
  id,
  entity: "'pairing'",
  codeHash: digest,
  claimHash: digest,
  createdAt: time,
  claimExpiresAt: time,
  approval: approval.or('null'),
  activation: activation.or('null'),
  revoked: action.or('null')
}).narrow(
  ({ createdAt, claimExpiresAt, approval, activation, revoked }) =>
    createdAt < claimExpiresAt &&
    (!approval
      ? !activation && !revoked
      : createdAt <= approval.at &&
        approval.at < claimExpiresAt &&
        (approval.expiresAt === null || approval.at < approval.expiresAt) &&
        (!activation ||
          (approval.at <= activation.at &&
            activation.at < claimExpiresAt &&
            (approval.expiresAt === null || activation.at < approval.expiresAt))) &&
        (!revoked ||
          (revoked.subject === approval.subject && revoked.at >= (activation ?? approval).at)))
);

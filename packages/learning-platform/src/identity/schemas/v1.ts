import { type } from 'arktype';
import { id } from '../../schemas/v1';

export const time = type('0 <= number.integer <= 8640000000000000');
export const label = type('1 <= string <= 100').narrow(
  (s) => s.trim() === s && !/[\u0000-\u001f\u007f]/.test(s)
);
export const email = type('string.email').atMostLength(254);
export const workspaceKind = type.enumerated('personal', 'organization');
export const role = type.enumerated('summary', 'events', 'typing');
export const digest = type(/^[a-f0-9]{64}$/);

const base = { '+': 'reject', schemaVersion: '1', id } as const;
const action = type({ '+': 'reject', subject: id, at: time });
const scope = { workspaceId: id, learnerId: id };
const workspace = type({
  ...base,
  entity: "'workspace'",
  name: label,
  kind: workspaceKind,
  created: action
});
const learner = type({
  ...base,
  entity: "'learner'",
  workspaceId: id,
  nickname: label,
  created: action
});
const invitation = type({
  ...base,
  entity: "'invitation'",
  ...scope,
  email,
  role,
  expiresAt: time,
  tokenHash: digest,
  created: action,
  accepted: action.or('null'),
  revoked: action.or('null')
}).narrow(
  (x) =>
    x.created.at < x.expiresAt &&
    (!x.accepted || (x.created.at <= x.accepted.at && x.accepted.at < x.expiresAt)) &&
    (!x.revoked ||
      (x.revoked.at >= (x.accepted ?? x.created).at && x.revoked.subject === x.created.subject))
);

const approval = type({
  '+': 'reject',
  ...scope,
  subject: id,
  at: time,
  expiresAt: time
});
const activation = type({ '+': 'reject', at: time, tokenHash: digest });
// אישור, מימוש וביטול הם מצבים באותה רשומה. כתיבה מתחרה אינה יכולה להחיות מכשיר שבוטל.
const pairing = type({
  ...base,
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
        approval.at < approval.expiresAt &&
        (!activation ||
          (approval.at <= activation.at &&
            activation.at < claimExpiresAt &&
            activation.at < approval.expiresAt)) &&
        (!revoked ||
          (revoked.subject === approval.subject && revoked.at >= (activation ?? approval).at)))
);
const attempts = type({
  ...base,
  entity: "'attempts'",
  until: time,
  count: '1 <= number.integer <= 10000'
});
const audit = type({
  ...base,
  entity: "'audit'",
  ...scope,
  subject: id,
  at: time,
  action: type.enumerated('events', 'typing', 'manage'),
  allowed: 'boolean',
  target: id.or('null')
});

// בחירת תצוגה של המורה לתלמיד אחד. אינה מוחקת הקצאה ואינה משנה הרשאה.
const visibility = type({
  ...base,
  entity: "'visibility'",
  ...scope,
  hidden: id.array().atMostLength(1000)
}).narrow((x) => x.id === x.learnerId && new Set(x.hidden).size === x.hidden.length);

// שם השדה nickname נשאר מגרסה 1. בממשק הוא שם התלמיד.
export const learnerV2 = learner.merge({
  '+': 'reject',
  schemaVersion: '2',
  group: label.or('null')
});

export const v1 = {
  workspace,
  learner,
  invitation,
  pairing,
  attempts,
  audit,
  visibility
} as const;

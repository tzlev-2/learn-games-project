import { type } from 'arktype';
import { id, permissions, pin, publication, observation, validItems } from 'learning-platform';

const name = type('string > 0').narrow((s) => Boolean(s.trim()));
const timestamp = type('0 <= number.integer <= 8640000000000000');
export const workspace = type({ id, name, kind: "'personal'|'organization'", owner: 'boolean' });
export const me = type({ subject: id, email: name, workspaces: workspace.array() });
export const learner = type({
  id,
  nickname: name,
  group: name.or('null'),
  permissions: permissions.array()
});
export const invitation = type({
  id,
  email: name,
  role: "'summary'|'events'|'typing'",
  expiresAt: timestamp,
  accepted: 'boolean'
});
export const device = type({
  id,
  expiresAt: timestamp.or('null'),
  'claimExpiresAt?': timestamp
});
export const deviceLink = type({ id, claimToken: /^[0-9a-f]{64}$/, expiresAt: timestamp });
export const issued = type({ id, token: name });
export const accepted = type({ id });
export const deleted = type('true');
export const signedIn = type({ url: name });
export const signedOut = type({ success: 'true', 'logoutPath?': "'/cdn-cgi/access/logout'" });
export const resource = type({ '+': 'reject', provider: "'private'", key: name, version: id });
export const edition = publication
  .merge({ revision: pin.get('revision') })
  .narrow((data) => validItems(data.items));
export const heads = pin.array().atMostLength(100);
export const hiddenIds = id.array();
const session = { schemaVersion: '1', gameId: id, skillId: id, 'content?': pin } as const;
export const summary = type({
  ...session,
  count: 'number.integer >= 0',
  updatedAt: timestamp,
  'correctedWords?': 'number.integer >= 0',
  metrics: 'unknown'
});
const count = type('number.integer >= 0');
export const metrics = type({
  started: count,
  completed: count,
  errors: count,
  hints: count
});
export const events = type({ ...session, redacted: 'boolean', events: observation.array() });

export type Workspace = typeof workspace.infer;
export type Account = typeof me.infer;
export type Learner = typeof learner.infer;
export type Invitation = typeof invitation.infer;
export type Device = typeof device.infer;
export type Summary = typeof summary.infer;
export type Details = typeof events.infer;
export type Metrics = typeof metrics.infer & { correctedWords?: number };

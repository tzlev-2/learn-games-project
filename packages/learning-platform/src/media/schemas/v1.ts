import { type } from 'arktype';
import { id } from '../../schemas/v1';

// ארכיון סגור. כל השדות, כולל תיאור הקובץ, מנוהלים עם מסמך המדיה.
export const mediaKey = type(
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
);
export const privateResource = type({
  '+': 'reject',
  provider: "'private'",
  key: mediaKey,
  version: type(/^[a-f0-9]{64}$/)
});
const common = {
  '+': 'reject',
  schemaVersion: '1',
  workspaceId: id,
  scope: "'library'",
  key: mediaKey,
  subject: id,
  receivedAt: '0 <= number.integer <= 8640000000000000',
  size: '1 <= number.integer <= 5242880'
} as const;

export const metadataV1 = type({
  ...common,
  mime: "'image/png' | 'image/jpeg'",
  width: '1 <= number.integer <= 8192',
  height: '1 <= number.integer <= 8192'
})
  .narrow(({ width, height }) => width * height <= 16_777_216)
  .or(
    type({
      ...common,
      mime: "'audio/wav' | 'audio/mpeg'",
      durationMs: '1 <= number.integer <= 120000'
    })
  );

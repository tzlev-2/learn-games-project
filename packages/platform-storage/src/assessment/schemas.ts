import { eventSchema } from 'learning-core';
import { assessment } from 'learning-engine';

// משתמשים באותו תחום ArkType שבו מוגדרת סכמת האירוע ההיסטורית.
const type = eventSchema.$.type;
export const scopeSchema = type({
  '+': 'reject',
  organization: 'string > 0',
  learner: 'string > 0',
  session: 'string > 0'
});
export type Scope = typeof scopeSchema.infer;

export const legacyAssessment = eventSchema
  .onUndeclaredKey('reject')
  .narrow((event) => Number.isFinite(event.at) && assessment.allows(event));

// גרסת המעטפת מנהלת גם את מבנה האירוע המקונן. session ו־id כבר נמצאים באירוע.
export const assessmentEventV1 = type({
  '+': 'reject',
  schemaVersion: '1',
  organization: 'string > 0',
  learner: 'string > 0',
  position: 'number.integer >= 0',
  event: legacyAssessment
});
export type AssessmentEventV1 = typeof assessmentEventV1.infer;

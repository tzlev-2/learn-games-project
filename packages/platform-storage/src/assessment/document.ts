import type { LearningEvent } from 'learning-core';
import { assessmentEventV1, legacyAssessment, type AssessmentEventV1, type Scope } from './schemas';

export function toV1(
  event: LearningEvent,
  { organization, learner }: Scope,
  position: number
): AssessmentEventV1 {
  return { schemaVersion: 1, organization, learner, position, event };
}

type ReadResult =
  | { ok: true; value: AssessmentEventV1 }
  | { ok: false; reason: 'invalid' | 'future' };

/** הגרסה הישנה כוללת אירוע בלבד. את מפתחותיו משלימים מהשורה המקורית. */
export function readAssessmentEvent(raw: unknown, scope: Scope, position: number): ReadResult {
  if (
    raw &&
    typeof raw === 'object' &&
    'schemaVersion' in raw &&
    typeof raw.schemaVersion === 'number' &&
    Number.isSafeInteger(raw.schemaVersion) &&
    raw.schemaVersion > 1
  )
    return { ok: false, reason: 'future' };
  const value = legacyAssessment.allows(raw) ? toV1(raw, scope, position) : raw;
  if (
    !assessmentEventV1.allows(value) ||
    value.organization !== scope.organization ||
    value.learner !== scope.learner ||
    value.event.session !== scope.session ||
    value.position !== position
  )
    return { ok: false, reason: 'invalid' };
  return { ok: true, value };
}

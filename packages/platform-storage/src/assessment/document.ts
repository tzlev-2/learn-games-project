import { readDocument } from 'learning-core/document';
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
  const doc = readDocument(raw, {
    version: 1,
    schema: assessmentEventV1,
    legacy: [{ schema: legacyAssessment, upgrade: (event) => toV1(event, scope, position) }]
  });
  if (!doc.ok) return { ok: false, reason: doc.reason === 'future' ? 'future' : 'invalid' };
  const { value } = doc;
  if (
    value.organization !== scope.organization ||
    value.learner !== scope.learner ||
    value.event.session !== scope.session ||
    value.position !== position
  )
    return { ok: false, reason: 'invalid' };
  return { ok: true, value };
}

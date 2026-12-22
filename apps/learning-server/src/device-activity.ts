import { learningEvents, validLetterAttempt, type Batch } from 'learning-platform';

/** המדיניות חלה בכניסה מהמכשיר בלבד. קריאת היסטוריה עוברת בקוראים התואמים לגרסה. */
export function acceptsDeviceBatch(session: string, input: Batch) {
  if (input.gameId === 'wordys-game' && input.skillId === 'spelling')
    return input.content !== undefined;
  return (
    input.gameId === 'find-letter-game' &&
    input.skillId === 'letter-recognition' &&
    input.content === undefined &&
    learningEvents(session, input.events).every(validLetterAttempt)
  );
}

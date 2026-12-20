// גרסה מפורשת ראשונה. המבנים הפנימיים נשארו זהים לגרסה השלישית.
import { history as previous } from './v3';
export const history = previous.and({ schemaVersion: '4' });

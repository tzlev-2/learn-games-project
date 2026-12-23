import type { Edition } from '../content';
import type { Pin } from '../schemas/v1';
import { defaultShelves } from './words';

export { defaultShelves, type DefaultShelf } from './words';
export { defaultMedia } from './media';

// הקידומת שמורה לאוספים המוכנים. השרת אינו מקבל פרסום תחתיה.
const prefix = 'default-';
export const isDefault = (id: string) => id.startsWith(prefix);
export const defaultId = (box: string) => prefix + box;

/**
 * כל קופסה היא אוסף. התוכן קבוע לכל מספר גרסה, כי מכשירים שומרים אותו ודיווחים נצמדים אליו.
 * תיקון מילה באוסף קיים מחייב גרסה חדשה, לצד הישנה.
 */
export const defaultCollections: { id: string; data: Edition }[] = defaultShelves.flatMap(
  ({ boxes }) =>
    boxes.map((box) => ({
      id: defaultId(box.id),
      data: {
        schemaVersion: 1,
        revision: 1,
        title: box.name,
        items: box.cards.map(({ id, word }) => ({ type: 'word', id, text: word }))
      }
    }))
);

export function defaultEdition(ref: Pin): Edition | undefined {
  return defaultCollections.find(({ id, data }) => id === ref.id && data.revision === ref.revision)
    ?.data;
}

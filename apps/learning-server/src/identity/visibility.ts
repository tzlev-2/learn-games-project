import { type } from 'arktype';
import { id, type Document, type Scope } from 'learning-platform/identity';
import { Rejection, unwrap, type IdentityOptions } from './support';

const request = type({
  '+': 'reject',
  ids: id.array().atLeastLength(1).atMostLength(20),
  hidden: 'boolean'
});

/** הסתרת אוספים מתלמיד אחד. האוסף וההקצאה נשארים, ואפשר להחזיר אותם לתצוגה. */
export function visibilityService({ store }: Pick<IdentityOptions, 'store'>) {
  const load = async (scope: Scope) => unwrap(await store.get('visibility', scope.learnerId));

  async function hidden(scope: Scope) {
    return (await load(scope))?.value.hidden ?? [];
  }

  async function change(scope: Scope, input: unknown) {
    if (!request.allows(input)) throw new Rejection('invalid');
    // שינוי מלשונית אחרת אינו נדרס. כל ניסיון מחושב מחדש על המצב השמור.
    for (let retry = 0; retry < 3; retry++) {
      const row = await load(scope);
      const ids = new Set(row?.value.hidden);
      for (const id of input.ids) {
        if (input.hidden) ids.add(id);
        else ids.delete(id);
      }
      if (ids.size > 1000) throw new Rejection('too_large');
      const next: Document<'visibility'> = {
        ...scope,
        schemaVersion: 1,
        entity: 'visibility',
        id: scope.learnerId,
        hidden: [...ids]
      };
      if (unwrap(await store.write(next, row?.revision ?? 0))) return next.hidden;
    }
    throw new Rejection('conflict');
  }

  return { hidden, change };
}

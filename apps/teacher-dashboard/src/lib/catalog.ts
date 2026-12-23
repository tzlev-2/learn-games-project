import type { Edition } from 'learning-platform';
import { collect, type Client, type ResponseTask } from './api';
import { hiddenIds } from './contracts';

export interface Row {
  id: string;
  data: Edition;
  personal?: Edition;
}
export interface Catalog {
  rows: Row[];
  /** אוספים שהמורה הסתיר מהתלמיד. */
  hidden: string[];
}

export const visibilityPath = (root: string) => root + '/visibility';

/** גרסאות התלמיד והספרייה מתקדמות בנפרד. כל קריאה נצמדת לגרסה שהתקבלה ברשימה המתאימה. */
export async function catalog(api: Client, library: string, root: string): ResponseTask<Catalog> {
  const [heads, assignments, hidden] = await Promise.all([
    api.list(library + '/content'),
    api.list(root + '/content'),
    api.request(visibilityPath(root), hiddenIds)
  ]);
  if (!heads.ok) return heads;
  if (!assignments.ok) return assignments;
  if (!hidden.ok) return hidden;
  const byId = new Map(assignments.value.map((ref) => [ref.id, ref]));
  const rows = await collect<Row>(heads.value, async (ref) => {
    const data = await api.read(library, ref);
    if (!data.ok) return data;
    const assigned = byId.get(ref.id);
    const personal = assigned ? await api.read(root, assigned) : undefined;
    if (personal && !personal.ok) return personal;
    return { ok: true, value: { id: ref.id, data: data.value, personal: personal?.value } };
  });
  return rows.ok ? { ok: true, value: { rows: rows.value, hidden: hidden.value } } : rows;
}

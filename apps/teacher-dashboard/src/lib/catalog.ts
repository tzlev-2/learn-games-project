import type { Edition } from 'learning-platform';
import { collect, type Client, type ResponseTask } from './api';

export interface Row {
  id: string;
  data: Edition;
  personal?: Edition;
}

/** גרסאות התלמיד והספרייה מתקדמות בנפרד. כל קריאה נצמדת לגרסה שהתקבלה ברשימה המתאימה. */
export async function catalog(api: Client, library: string, root: string): ResponseTask<Row[]> {
  const [heads, assignments] = await Promise.all([
    api.list(library + '/content'),
    api.list(root + '/content')
  ]);
  if (!heads.ok) return heads;
  if (!assignments.ok) return assignments;
  const byId = new Map(assignments.value.map((ref) => [ref.id, ref]));
  return collect(heads.value, async (ref) => {
    const data = await api.read(library, ref);
    if (!data.ok) return data;
    const assigned = byId.get(ref.id);
    const personal = assigned ? await api.read(root, assigned) : undefined;
    if (personal && !personal.ok) return personal;
    return { ok: true, value: { id: ref.id, data: data.value, personal: personal?.value } };
  });
}

import { defaultShelves as shared } from 'learning-platform/defaults';
import type { Shelf } from '$lib/types';

/** המקור משותף לשרת ולאזור המורה, כדי שדיווח על מילה ייבדק מול אותה רשימה. */
export const defaultShelves: Shelf[] = shared;

import { publish, validItems, type Publication, type Resource } from 'learning-platform';
import { resource } from './contracts';

export type Word = Extract<Publication['items'][number], { type: 'word' }>;
export interface Draft {
  title: string;
  items: Word[];
}
export type Problem = 'incomplete' | 'duplicate' | 'mismatch' | 'unsupported';

export const maxWords = 200;

export function emptyDraft(): Draft {
  return { title: '', items: [{ id: 'word-1', type: 'word', text: '' }] };
}

export function asDraft(data: Publication): Draft | null {
  const items = data.items.filter((item): item is Word => item.type === 'word');
  return items.length === data.items.length && items.length > 0 && items.length <= maxWords
    ? { title: data.title, items: items.map((item) => ({ ...item })) }
    : null;
}

function plain(text: string) {
  return text.replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/gu, '');
}

/** מילה מנוקדת שהוקלדה בשדה היעד נשמרת גם לתצוגה. */
export function prepare(
  draft: Draft,
  expectedRevision: number
):
  | { ok: true; value: Draft & { schemaVersion: 1; expectedRevision: number } }
  | { ok: false; reason: Problem } {
  const items: Word[] = [];
  for (const item of draft.items) {
    const raw = item.text.trim();
    const text = plain(raw);
    const vocalizedText = item.vocalizedText?.trim() || (raw !== text ? raw : '');
    const spokenText = item.spokenText?.trim();
    if (!text.trim()) return { ok: false, reason: 'incomplete' };
    if (vocalizedText && plain(vocalizedText) !== text) return { ok: false, reason: 'mismatch' };
    if (
      (item.image && !resource.allows(item.image)) ||
      (item.audio && !resource.allows(item.audio))
    )
      return { ok: false, reason: 'unsupported' };
    items.push({
      id: item.id,
      type: 'word',
      text,
      ...(vocalizedText && { vocalizedText }),
      ...(spokenText && { spokenText }),
      ...(item.image && { image: item.image }),
      ...(item.audio && { audio: item.audio })
    });
  }
  const value = { schemaVersion: 1 as const, title: draft.title.trim(), expectedRevision, items };
  if (!publish.allows(value) || !validItems(items)) return { ok: false, reason: 'incomplete' };
  if (new Set(items.map((item) => item.text.normalize('NFC'))).size !== items.length)
    return { ok: false, reason: 'duplicate' };
  return { ok: true, value };
}

export function replaceFile(item: Word, kind: 'image' | 'audio', file?: Resource) {
  const next = { ...item };
  if (file) next[kind] = file;
  else delete next[kind];
  return next;
}
